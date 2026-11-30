import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Sparkles,
  Star,
  Ticket,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import {
  computePublicReviewTagsForMerchant,
  generateWhyThisSummary,
} from '../../logic/topgoEngine';
import { formatPriceLevel, SafeImage } from '../shared/TopGoBrand';

interface UserShopDetailProps {
  merchantId: string;
  onBack: () => void;
  onOpenDealCheckout: (dealId: string) => void;
  onBookingCreated: () => void;
}

type DetailTab = 'deals' | 'menu' | 'reviews' | 'photos' | 'vouchers';

export const UserShopDetail: React.FC<UserShopDetailProps> = ({
  merchantId,
  onBack,
  onOpenDealCheckout,
  onBookingCreated,
}) => {
  const {
    state,
    language,
    toggleSavedShop,
    createBooking,
    submitReview,
    claimShopVoucher,
    reportReview,
    showToast,
  } = useTopGo();

  const merchant = state.merchants.find((m) => m.id === merchantId);
  const [activeTab, setActiveTab] = useState<DetailTab>('deals');
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];

  // Booking form state
  const [bkDate, setBkDate] = useState('2026-12-08');
  const [bkTime, setBkTime] = useState('19:00');
  const [bkGuests, setBkGuests] = useState(2);
  const [bkName, setBkName] = useState(currentUser.name);
  const [bkPhone, setBkPhone] = useState(currentUser.phone);
  const [bkEmail, setBkEmail] = useState(currentUser.email);
  const [bkNotes, setBkNotes] = useState('');
  const [bkError, setBkError] = useState('');

  // Review form state
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revKeywords, setRevKeywords] = useState<string[]>(['Good for groups']);
  const [revError, setRevError] = useState('');

  const approvedPhotos = useMemo(() => {
    if (!merchant) return [];
    const approved = merchant.photos.filter((p) => p.approvalStatus === 'approved');
    return approved.length > 0 ? approved : merchant.photos;
  }, [merchant]);

  if (!merchant) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center">
        <p className="text-slate-600">Shop not found.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold cursor-pointer"
        >
          Back
        </button>
      </div>
    );
  }

  const isSaved = currentUser.savedShopIds.includes(merchant.id);
  const mainCategory = state.categories.find((c) => c.id === merchant.mainCategoryId);
  const subcategories = state.subcategories.filter(
    (s) => s.status === 'active' && merchant.subcategoryIds.includes(s.id)
  );
  const merchantDefinedTags = state.merchantTags.filter(
    (mt) => mt.status === 'active' && merchant.merchantTagIds.includes(mt.id)
  );
  const verifiedReviewTags = computePublicReviewTagsForMerchant(
    merchant.id,
    state.reviews,
    state.reviewTags,
    state.recommendationSettings.minReviewTagThreshold
  );
  const activePaymentMethods = state.paymentMethods.filter(
    (pm) => pm.status === 'active' && merchant.paymentMethodIds.includes(pm.id)
  );
  const shopDeals = state.groupDeals.filter(
    (d) => d.merchantId === merchant.id && d.status === 'active'
  );
  const shopMenu = state.menuItems.filter(
    (mi) => mi.merchantId === merchant.id && mi.status === 'active'
  );
  const shopReviews = state.reviews.filter(
    (r) => r.merchantId === merchant.id && r.status === 'approved'
  );
  const whyThisText = generateWhyThisSummary(
    merchant,
    state.reviews,
    state.reviewTags,
    state.recommendationSettings.minReviewTagThreshold
  );

  const groupedMenu = shopMenu.reduce<Record<string, typeof shopMenu>>((acc, item) => {
    acc[item.menuCategory] = acc[item.menuCategory] || [];
    acc[item.menuCategory].push(item);
    return acc;
  }, {});

  const shopVoucherOffers = [
    {
      title: `$10 Off Dining at ${merchant.name} ($50+ spend)`,
      discountLabel: '$10 OFF',
    },
    {
      title: `Complimentary Welcome Drink with ABA Pay`,
      discountLabel: 'FREE DRINK',
    },
  ];

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bkDate || !bkTime || !bkName.trim() || !bkPhone.trim()) {
      setBkError('Please fill in date, time, contact name, and phone number.');
      return;
    }
    setBkError('');
    createBooking({
      merchantId: merchant.id,
      userId: currentUser.id,
      customerName: bkName.trim(),
      customerPhone: bkPhone.trim(),
      customerEmail: bkEmail.trim() || currentUser.email,
      date: bkDate,
      time: bkTime,
      guests: bkGuests,
      notes: bkNotes.trim(),
    });
    setBookingModalOpen(false);
    showToast(`Booking request sent to ${merchant.name}!`);
    onBookingCreated();
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (revComment.trim().length < 10) {
      setRevError('Please write at least 10 characters describing your experience.');
      return;
    }
    setRevError('');
    submitReview({
      merchantId: merchant.id,
      rating: revRating,
      comment: revComment.trim(),
      keywords: revKeywords,
    });
    setRevComment('');
    setReviewModalOpen(false);
    showToast('Review published! Verified Review Tags & AI Summary updated.');
  };

  const currentPhoto = approvedPhotos[selectedPhotoIdx] ?? approvedPhotos[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6 pb-24 md:pb-12">
      {/* Back + Action Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={() => {
            toggleSavedShop(merchant.id);
            showToast(isSaved ? 'Removed from Saved Shops.' : `Saved ${merchant.name}.`);
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            isSaved
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
          <span>{isSaved ? t(language, 'saved') : t(language, 'save')}</span>
        </button>
      </div>

      {/* Hero Split: Gallery + Core Shop Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
            <SafeImage
              src={currentPhoto?.url}
              alt={currentPhoto?.caption || merchant.name}
            />
          </div>
          {approvedPhotos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {approvedPhotos.map((ph, idx) => (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => setSelectedPhotoIdx(idx)}
                  aria-label={`View photo ${idx + 1}: ${ph.caption}`}
                  className={`w-24 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    idx === selectedPhotoIdx ? 'border-green-600' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={ph.url} alt={ph.caption} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-green-700">
                {mainCategory ? getLocalizedName(mainCategory.name, language) : ''}
                {subcategories.length > 0 &&
                  ` · ${subcategories.map((s) => getLocalizedName(s.name, language)).join(' / ')}`}
              </p>
              <h1 className="font-display font-bold text-slate-900 text-2xl mt-1">
                {merchant.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600 mt-2 tabular-nums">
                <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {merchant.rating.toFixed(1)}
                </span>
                <span>({merchant.reviewCount} reviews)</span>
                <span aria-hidden="true">·</span>
                <span>{formatPriceLevel(merchant.priceLevel)} (~${merchant.avgPriceUsd}/pp)</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-700 font-medium">{merchant.rankingLabel}</span>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {merchant.description}
            </p>

            <div className="space-y-2.5 pt-3 border-t border-slate-100 text-sm">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <span
                    className={`font-semibold ${
                      merchant.isOpenNow ? 'text-green-700' : 'text-rose-600'
                    }`}
                  >
                    {merchant.isOpenNow ? t(language, 'openNow') : t(language, 'closed')}
                  </span>
                  <span className="text-slate-500"> · {merchant.businessHours}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <span className="text-slate-700">
                  {merchant.address}, {merchant.city} ({merchant.distanceKm.toFixed(1)} km)
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <span className="text-slate-700 tabular-nums">{merchant.phone}</span>
              </div>
            </div>

            {activePaymentMethods.length > 0 && (
              <div className="pt-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Accepted Payments: </span>
                {activePaymentMethods.map((p) => p.name).join(' · ')}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setBookingModalOpen(true)}
              className="col-span-2 py-3 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>{t(language, 'bookTable')}</span>
            </button>
            <button
              type="button"
              onClick={() => setMapModalOpen(true)}
              className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{t(language, 'directions')}</span>
            </button>
            <a
              href={`tel:${merchant.phone.replace(/\s+/g, '')}`}
              className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{t(language, 'callShop')}</span>
            </a>
          </div>
        </div>
      </div>

      {/* AI Review Summary ("Why This") + Dual-Source Tags */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {merchant.aiSummaryEnabled && (
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-green-700">
              <Sparkles className="w-4 h-4" />
              <h2 className="font-display font-bold text-slate-900 text-sm">
                {t(language, 'whyThis')}
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{whyThisText}</p>
            <p className="text-xs text-slate-400">
              Synthesized from approved guest reviews · Min tag display threshold:{' '}
              {state.recommendationSettings.minReviewTagThreshold} mentions
            </p>
          </section>
        )}

        <section
          className={`${
            merchant.aiSummaryEnabled ? 'lg:col-span-5' : 'lg:col-span-12'
          } bg-white rounded-2xl border border-slate-200 p-5 space-y-4`}
        >
          <div>
            <h3 className="text-xs font-semibold text-slate-500">
              {t(language, 'merchantTags')} (Platform-defined, selected by store)
            </h3>
            <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">
              {merchantDefinedTags.length > 0
                ? merchantDefinedTags
                    .map((mt) => getLocalizedName(mt.name, language))
                    .join(' · ')
                : 'No merchant amenities selected yet.'}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500">
              {t(language, 'reviewTags')} (From verified customer reviews)
            </h3>
            {verifiedReviewTags.length > 0 ? (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-1.5 text-sm">
                {verifiedReviewTags.map((rt) => (
                  <span
                    key={rt.keyword}
                    className="text-green-800 font-medium tabular-nums"
                  >
                    {getLocalizedName(rt.label, language)}{' '}
                    <span className="text-slate-400 text-xs">({rt.count})</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 mt-1.5">
                Needs at least {state.recommendationSettings.minReviewTagThreshold} verified
                mentions before public display.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Tabbed Sections: Deals, Menu, Reviews, Photos, Shop Vouchers */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div
          className="flex items-center gap-1 px-4 pt-3 border-b border-slate-200 overflow-x-auto no-scrollbar"
          role="tablist"
        >
          {(
            [
              { id: 'deals', label: `${t(language, 'deals')} (${shopDeals.length})` },
              { id: 'menu', label: `${t(language, 'menu')} (${shopMenu.length})` },
              { id: 'reviews', label: `${t(language, 'reviews')} (${shopReviews.length})` },
              { id: 'photos', label: `${t(language, 'photos')} (${approvedPhotos.length})` },
              { id: 'vouchers', label: t(language, 'vouchers') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-green-600 text-green-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'deals' && (
            <div className="space-y-4">
              {shopDeals.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No active group deals for this shop right now.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {shopDeals.map((deal) => {
                    const pct = Math.round(
                      ((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100
                    );
                    return (
                      <div
                        key={deal.id}
                        className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl border border-slate-200"
                      >
                        <div className="w-full sm:w-32 h-28 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                          <SafeImage src={deal.image} alt={deal.title} />
                        </div>
                        <div className="flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <h3 className="font-display font-bold text-slate-900 text-sm">
                              {deal.title}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                              {deal.description}
                            </p>
                            <p className="text-xs text-slate-400 mt-1 tabular-nums">
                              Valid {deal.validFrom} to {deal.validTo} · {deal.stock} left
                            </p>
                          </div>
                          <div className="flex items-center justify-between pt-2">
                            <div className="flex items-baseline gap-2 tabular-nums">
                              <span className="font-display font-bold text-green-700 text-lg">
                                ${deal.dealPrice}
                              </span>
                              <span className="text-xs text-slate-400 line-through">
                                ${deal.originalPrice}
                              </span>
                              <span className="text-xs font-semibold text-green-700">
                                Save {pct}%
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenDealCheckout(deal.id)}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
                            >
                              {t(language, 'buyDeal')}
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

          {activeTab === 'menu' && (
            <div className="space-y-6">
              {Object.keys(groupedMenu).length === 0 ? (
                <p className="text-sm text-slate-500">
                  Menu items have not been published by this merchant yet.
                </p>
              ) : (
                Object.entries(groupedMenu).map(([catName, items]) => (
                  <div key={catName} className="space-y-3">
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      {catName}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex gap-3.5 p-3.5 rounded-xl border border-slate-200"
                        >
                          <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                            <SafeImage src={item.image} alt={item.name} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-semibold text-slate-900 text-sm">
                                {item.name}
                              </h4>
                              <span className="font-display font-bold text-slate-900 text-sm tabular-nums shrink-0">
                                ${item.price.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                              {item.description}
                            </p>
                            {!item.available && (
                              <p className="text-xs font-medium text-rose-600 mt-1">
                                Currently sold out
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600 tabular-nums">
                  Showing {shopReviews.length} approved guest reviews
                </p>
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  {t(language, 'writeReview')}
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {shopReviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-slate-900">
                          {rev.userName}
                        </span>
                        <span className="text-xs text-slate-400 ml-2 tabular-nums">
                          {rev.createdAt}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}.0
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            reportReview(rev.id, 'Flagged by community member');
                            showToast('Review flagged for Platform CMS moderation.');
                          }}
                          className="text-xs text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          Report
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                    {rev.extractedKeywords.length > 0 && (
                      <p className="text-xs text-slate-500">
                        Mentioned: {rev.extractedKeywords.join(' · ')}
                      </p>
                    )}
                    {rev.merchantReply && (
                      <div className="mt-2 bg-slate-50 rounded-xl p-3.5 text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">
                          Merchant Reply ({rev.merchantReplyAt}):{' '}
                        </span>
                        {rev.merchantReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'photos' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {approvedPhotos.map((ph) => (
                <figure
                  key={ph.id}
                  className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                >
                  <div className="aspect-[4/3]">
                    <SafeImage src={ph.url} alt={ph.caption} />
                  </div>
                  <figcaption className="p-3 text-xs text-slate-600">
                    {ph.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}

          {activeTab === 'vouchers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shopVoucherOffers.map((offer) => (
                <div
                  key={offer.title}
                  className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
                      <Ticket className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-green-700">
                        {offer.discountLabel}
                      </p>
                      <h4 className="font-semibold text-sm text-slate-900 mt-0.5">
                        {offer.title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">Valid until 2026-12-31</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const v = claimShopVoucher(
                        merchant.id,
                        offer.title,
                        offer.discountLabel
                      );
                      showToast(`Voucher ${v.code} saved to My Deals!`);
                    }}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Claim
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Booking Modal */}
      {bookingModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Book table at ${merchant.name}`}
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Reserve at {merchant.name}
                </h2>
                <p className="text-xs text-slate-500">{merchant.address}</p>
              </div>
              <button
                type="button"
                onClick={() => setBookingModalOpen(false)}
                aria-label="Close booking dialog"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleBookingSubmit} className="p-6 space-y-4">
              {bkError && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 px-3 py-2 rounded-lg">
                  {bkError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700">
                  Date
                  <input
                    type="date"
                    value={bkDate}
                    onChange={(e) => setBkDate(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Time
                  <select
                    value={bkTime}
                    onChange={(e) => setBkTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  >
                    {['11:30', '12:30', '14:00', '17:30', '18:30', '19:00', '20:00', '21:00'].map(
                      (slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      )
                    )}
                  </select>
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Number of Guests
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={bkGuests}
                  onChange={(e) => setBkGuests(Number(e.target.value))}
                  required
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm tabular-nums"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700">
                  Contact Name
                  <input
                    type="text"
                    value={bkName}
                    onChange={(e) => setBkName(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Phone Number
                  <input
                    type="tel"
                    value={bkPhone}
                    onChange={(e) => setBkPhone(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Email
                <input
                  type="email"
                  value={bkEmail}
                  onChange={(e) => setBkEmail(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Special Requests (optional)
                <textarea
                  rows={2}
                  value={bkNotes}
                  onChange={(e) => setBkNotes(e.target.value)}
                  placeholder="Outdoor seating, dietary notes..."
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </label>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  className="flex-1 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Write Review Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Write a Review"
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Review {merchant.name}
              </h2>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                aria-label="Close review dialog"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReviewSubmit} className="p-6 space-y-4">
              {revError && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 px-3 py-2 rounded-lg">
                  {revError}
                </p>
              )}
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Rating
                </span>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRevRating(n)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        revRating >= n
                          ? 'bg-amber-50 border-amber-400 text-amber-800'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      {n}★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  What stood out? (Feeds real Review Tags)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {state.reviewTags
                    .filter((rt) => rt.status === 'approved')
                    .map((rt) => {
                      const active = revKeywords.includes(rt.keyword);
                      return (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() =>
                            setRevKeywords((prev) =>
                              prev.includes(rt.keyword)
                                ? prev.filter((k) => k !== rt.keyword)
                                : [...prev, rt.keyword]
                            )
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                            active
                              ? 'bg-green-600 border-green-600 text-white'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {rt.label.en}
                        </button>
                      );
                    })}
                </div>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Your Review
                <textarea
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  required
                  placeholder="Share details about the ambiance, dishes, and service..."
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </label>
              <button
                type="submit"
                className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
              >
                Submit Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Map Navigation Modal */}
      {mapModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Shop Map Location"
        >
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Map & Directions — {merchant.name}
              </h2>
              <button
                type="button"
                onClick={() => setMapModalOpen(false)}
                aria-label="Close map modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="relative h-56 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                <svg
                  viewBox="0 0 400 220"
                  className="w-full h-full"
                  aria-label="Stylized Phnom Penh district map"
                >
                  <rect width="400" height="220" fill="#F1F5F9" />
                  <path d="M0 70 H400 M0 150 H400 M110 0 V220 M270 0 V220" stroke="#CBD5E1" strokeWidth="6" />
                  <path d="M330 0 C320 80 355 140 340 220" stroke="#93C5FD" strokeWidth="26" fill="none" />
                  <circle cx="195" cy="110" r="28" fill="#16A34A" fillOpacity="0.16" />
                  <circle cx="195" cy="110" r="8" fill="#16A34A" />
                </svg>
                <div className="absolute bottom-3 left-3 bg-white/95 px-3 py-2 rounded-xl border border-slate-200 text-xs shadow-xs">
                  <p className="font-semibold text-slate-900">{merchant.name}</p>
                  <p className="text-slate-500 tabular-nums">
                    {merchant.lat.toFixed(4)}° N, {merchant.lng.toFixed(4)}° E ·{' '}
                    {merchant.distanceKm.toFixed(1)} km away
                  </p>
                </div>
              </div>
              <div className="text-sm text-slate-700">
                <p className="font-semibold text-slate-900">{merchant.address}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {merchant.district}, {merchant.city} · Est. 6 min by tuk-tuk
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMapModalOpen(false);
                  showToast(`Turn-by-turn navigation started to ${merchant.name}.`);
                }}
                className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
              >
                Start Navigation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
