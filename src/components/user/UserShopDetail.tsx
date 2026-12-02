import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Navigation,
  Package,
  Phone,
  Sparkles,
  Star,
  Ticket,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useCategoryPrototype } from '../../context/CategoryPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import {
  computePublicReviewTagsForMerchant,
  generateWhyThisSummary,
  getMerchantDistanceKm,
} from '../../logic/topgoEngine';
import { SafeImage, StatusLabel, formatPriceLevel } from '../shared/TopGoBrand';

type ShopTab = 'products' | 'deals' | 'menu' | 'reviews' | 'photos' | 'vouchers';

export const UserShopDetail: React.FC<{
  merchantId: string;
  onBack: () => void;
  onOpenDeals: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenBookings: () => void;
}> = ({ merchantId, onBack, onOpenDeals, onOpenProduct, onOpenBookings }) => {
  const {
    state,
    language,
    userCoordinates,
    userSession,
    toggleSavedShop,
    recordShopViewed,
    createBookingAsync,
    submitReviewAsync,
    reportReview,
    claimShopVoucher,
    showToast,
  } = useTopGo();
  const { catalogItems, menuCategories, getProductPathLabels } = useCategoryPrototype();

  const [activeTab, setActiveTab] = useState<ShopTab>('menu');
  const [selectedMenuGroupFilter, setSelectedMenuGroupFilter] = useState<string>('all');
  const [photoIdx, setPhotoIdx] = useState(0);
  const [navigateOpen, setNavigateOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reportReviewId, setReportReviewId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  // Booking form state
  const currentUser =
    userSession?.user ??
    state.users.find((u) => u.id === state.currentUserId) ??
    state.users[0];

  const [bkDate, setBkDate] = useState('2026-12-05');
  const [bkTime, setBkTime] = useState('19:00');
  const [bkGuests, setBkGuests] = useState(2);
  const [bkName, setBkName] = useState(currentUser?.name ?? '');
  const [bkPhone, setBkPhone] = useState(currentUser?.phone ?? '');
  const [bkNotes, setBkNotes] = useState('');
  const [bkLoading, setBkLoading] = useState(false);
  const [bkError, setBkError] = useState<string | null>(null);

  // Review form state
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revKeywords, setRevKeywords] = useState<string[]>([]);
  const [revLoading, setRevLoading] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);

  const recordedRef = useRef<string | null>(null);

  const merchant = useMemo(
    () => state.merchants.find((m) => m.id === merchantId && m.status === 'active'),
    [state.merchants, merchantId]
  );

  useEffect(() => {
    setSelectedMenuGroupFilter('all');
    if (merchant && recordedRef.current !== merchant.id) {
      recordedRef.current = merchant.id;
      void recordShopViewed(merchant.id);
    }
  }, [merchant, merchantId, recordShopViewed]);

  if (!merchant) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700">
          This shop is currently unavailable or pending approval.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold cursor-pointer"
        >
          Back
        </button>
      </div>
    );
  }

  const isSaved = (currentUser?.savedShopIds ?? []).includes(merchant.id);
  const distKm = getMerchantDistanceKm(merchant, userCoordinates);
  const approvedPhotos = merchant.photos.filter((p) => p.approvalStatus === 'approved');
  const gallery = approvedPhotos.length > 0 ? approvedPhotos : merchant.photos;
  const currentPhoto = gallery[photoIdx % Math.max(1, gallery.length)];

  const category = state.categories.find((c) => c.id === merchant.mainCategoryId);
  const subcategories = state.subcategories.filter((s) =>
    merchant.subcategoryIds.includes(s.id)
  );
  const acceptedPayments = state.paymentMethods.filter(
    (pm) => pm.status === 'active' && merchant.paymentMethodIds.includes(pm.id)
  );
  const merchantTags = state.merchantTags.filter(
    (mt) => mt.status === 'active' && merchant.merchantTagIds.includes(mt.id)
  );
  const publicReviewTags = computePublicReviewTagsForMerchant(
    merchant.id,
    state.reviews,
    state.reviewTags,
    state.recommendationSettings.minReviewTagThreshold
  );
  const whyThis = generateWhyThisSummary(
    merchant,
    state.reviews,
    state.reviewTags,
    state.recommendationSettings.minReviewTagThreshold
  );

  const publishedProducts = state.products.filter(
    (p) => p.merchantId === merchant.id && p.status === 'published'
  );
  const activeCatalogItems = catalogItems.filter(
    (item) => item.merchantId === merchant.id && item.status === 'active'
  );
  const activeMenuItems = state.menuItems.filter(
    (mi) => mi.merchantId === merchant.id && mi.status === 'active'
  );
  const menuCount =
    activeCatalogItems.length > 0 ? activeCatalogItems.length : activeMenuItems.length;

  const groupedCatalogByMenuCategory = (() => {
    const groups = new Map<
      string,
      {
        id: string;
        label: string;
        order: number;
        items: typeof activeCatalogItems;
      }
    >();

    for (const item of activeCatalogItems) {
      const mc = menuCategories.find((m) => m.id === item.menuCategoryId);
      const groupId = mc?.id ?? item.menuCategoryId ?? 'other';
      const label = mc ? getLocalizedName(mc.name, language) : 'Menu Items';
      const order = mc?.displayOrder ?? 999;
      const existing = groups.get(groupId);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(groupId, { id: groupId, label, order, items: [item] });
      }
    }

    return Array.from(groups.values()).sort((a, b) => a.order - b.order);
  })();
  const liveDeals = state.groupDeals.filter(
    (d) => d.merchantId === merchant.id && d.status === 'active' && d.stock > 0
  );
  const approvedReviews = state.reviews.filter(
    (r) => r.merchantId === merchant.id && r.status === 'approved'
  );
  const shopVouchers = state.vouchers.filter(
    (v) => v.merchantId === merchant.id && v.type === 'shop_voucher'
  );

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBkError(null);
    setBkLoading(true);
    const res = await createBookingAsync({
      merchantId: merchant.id,
      userId: currentUser.id,
      customerName: bkName,
      customerPhone: bkPhone,
      customerEmail: currentUser.email,
      date: bkDate,
      time: bkTime,
      guests: bkGuests,
      notes: bkNotes,
    });
    setBkLoading(false);
    if (!res.ok) {
      setBkError(res.error ?? 'Failed to create booking.');
      return;
    }
    setBookingOpen(false);
    showToast(`Booking request sent to ${merchant.name}.`);
    onOpenBookings();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError(null);
    setRevLoading(true);
    const res = await submitReviewAsync({
      merchantId: merchant.id,
      rating: revRating,
      comment: revComment,
      keywords: revKeywords,
    });
    setRevLoading(false);
    if (!res.ok) {
      setRevError(res.error ?? 'Failed to submit review.');
      return;
    }
    setRevComment('');
    setRevKeywords([]);
    setReviewOpen(false);
    showToast('Review published! Thank you for sharing.');
  };

  const handleReportReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReviewId) return;
    reportReview(reportReviewId, reportReason.trim() || 'Inappropriate or spam content');
    setReportReviewId(null);
    setReportReason('');
    showToast('Review reported for Platform moderation.');
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${merchant.lat},${merchant.lng}`;

  return (
    <div className="pb-6">
      {/* Top Bar */}
      <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleSavedShop(merchant.id)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isSaved
                ? 'border-rose-200 bg-rose-50 text-rose-600'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{isSaved ? t(language, 'saved') : t(language, 'save')}</span>
          </button>
        </div>
      </div>

      {/* Hero Photo Gallery */}
      <div className="relative h-56 bg-slate-100">
        <SafeImage
          src={currentPhoto?.url}
          alt={currentPhoto?.caption || merchant.name}
          fallbackTitle={merchant.name}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
              merchant.isOpenNow ? 'bg-emerald-600' : 'bg-slate-800/90'
            }`}
          >
            {merchant.isOpenNow ? t(language, 'openNow') : t(language, 'closed')} ·{' '}
            {merchant.businessHours}
          </span>
          {gallery.length > 1 && (
            <span className="text-[11px] font-semibold bg-black/50 px-2 py-0.5 rounded-md tabular-nums">
              {(photoIdx % gallery.length) + 1}/{gallery.length}
            </span>
          )}
        </div>
        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setPhotoIdx((i) => (i - 1 + gallery.length) % gallery.length)}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPhotoIdx((i) => (i + 1) % gallery.length)}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      <div className="px-3.5 pt-4 space-y-4">
        {/* Core Shop Info */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h1 className="font-display font-extrabold text-lg text-slate-900 leading-snug">
                {merchant.name}
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {merchant.rating.toFixed(1)} ({merchant.reviewCount})
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {category ? getLocalizedName(category.name, language) : ''}
              {subcategories.length > 0
                ? ` · ${subcategories.map((s) => getLocalizedName(s.name, language)).join(', ')}`
                : ''}
            </p>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{merchant.description}</p>

          <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-700">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-green-600 shrink-0" />
              <span className="truncate">
                {merchant.district}, {merchant.city}
              </span>
            </div>
            <div className="flex items-center gap-1.5 tabular-nums">
              <Navigation className="w-3.5 h-3.5 text-green-600 shrink-0" />
              <span>
                {distKm.toFixed(1)} km · ~${merchant.avgPriceUsd} ({formatPriceLevel(merchant.priceLevel)})
              </span>
            </div>
            <div className="flex items-center gap-1.5 col-span-2 text-slate-500">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{merchant.address}</span>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setBookingOpen(true)}
              className="py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{t(language, 'bookTable')}</span>
            </button>
            <button
              type="button"
              onClick={() => setNavigateOpen(true)}
              className="py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-green-700" />
              <span>{t(language, 'directions')}</span>
            </button>
            <a
              href={`tel:${merchant.phone.replace(/\s+/g, '')}`}
              className="py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-green-700" />
              <span>{t(language, 'callShop')}</span>
            </a>
          </div>
        </div>

        {/* AI Review Summary */}
        {merchant.aiSummaryEnabled && (
          <div className="rounded-2xl bg-gradient-to-br from-green-50 to-emerald-50/70 border border-green-200 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-green-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t(language, 'whyThis')}</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{whyThis}</p>
          </div>
        )}

        {/* Dual Tags + Accepted Payment Methods */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          {merchantTags.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t(language, 'merchantTags')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {merchantTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700"
                  >
                    {getLocalizedName(tag.name, language)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {publicReviewTags.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t(language, 'reviewTags')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {publicReviewTags.map((rt) => (
                  <span
                    key={rt.keyword}
                    className="px-2.5 py-1 rounded-lg bg-green-50 border border-green-200 text-xs font-semibold text-green-800 tabular-nums"
                  >
                    {getLocalizedName(rt.label, language)} · {rt.count}
                  </span>
                ))}
              </div>
            </div>
          )}

          {acceptedPayments.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t(language, 'paymentMethods')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {acceptedPayments.map((pm) => (
                  <span
                    key={pm.id}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-xs font-semibold"
                  >
                    {pm.labels ? getLocalizedName(pm.labels, language) : pm.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Section Tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'menu', label: `${t(language, 'menu')} (${menuCount})` },
              { id: 'products', label: `${t(language, 'products')} (${publishedProducts.length})` },
              { id: 'deals', label: `${t(language, 'deals')} (${liveDeals.length})` },
              { id: 'reviews', label: `${t(language, 'reviews')} (${approvedReviews.length})` },
              { id: 'photos', label: `${t(language, 'photos')} (${gallery.length})` },
              { id: 'vouchers', label: t(language, 'vouchers') },
            ] as { id: ShopTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer border transition-colors ${
                activeTab === tab.id
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="space-y-2.5">
            {publishedProducts.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
                No published catalog products listed yet for this shop. Check Menu & Services!
              </div>
            ) : (
              publishedProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => onOpenProduct(product.id)}
                  className="w-full text-left rounded-2xl bg-white border border-slate-200 p-3 flex gap-3 cursor-pointer hover:border-green-500"
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <SafeImage src={product.images[0]} alt={product.name} />
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="font-display font-bold text-sm text-slate-900 line-clamp-1 inline-flex items-center gap-1">
                        <Package className="w-3.5 h-3.5 text-green-600 shrink-0" />
                        <span className="truncate">{product.name}</span>
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                        {product.description}
                      </p>
                    </div>
                    <p className="font-display font-extrabold text-sm text-green-700 tabular-nums mt-1">
                      ${product.price.toFixed(2)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {/* DEALS TAB */}
        {activeTab === 'deals' && (
          <div className="space-y-2.5">
            {liveDeals.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
                No active deals for this shop right now.
              </div>
            ) : (
              liveDeals.map((deal) => (
                <div
                  key={deal.id}
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2.5"
                >
                  <div className="flex gap-3">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage src={deal.image} alt={deal.title} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display font-bold text-sm text-slate-900">
                        {deal.title}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                        {deal.description}
                      </p>
                      <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
                        <span className="font-display font-extrabold text-base text-green-700">
                          ${deal.dealPrice}
                        </span>
                        <span className="text-xs text-slate-400 line-through">
                          ${deal.originalPrice}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          · {deal.stock} left
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenDeals}
                    className="w-full py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {t(language, 'claimDeal')}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* MENU & SERVICES TAB (Grouped by Menu Category with separate Product Category / Subcategory metadata) */}
        {activeTab === 'menu' && (
          <div className="space-y-3">
            {activeCatalogItems.length > 0 ? (
              <>
                {groupedCatalogByMenuCategory.length > 1 && (
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedMenuGroupFilter('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border shrink-0 cursor-pointer ${
                        selectedMenuGroupFilter === 'all'
                          ? 'bg-green-600 border-green-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      All ({activeCatalogItems.length})
                    </button>
                    {groupedCatalogByMenuCategory.map((group) => (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => setSelectedMenuGroupFilter(group.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border shrink-0 cursor-pointer ${
                          selectedMenuGroupFilter === group.id
                            ? 'bg-green-600 border-green-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {group.label} ({group.items.length})
                      </button>
                    ))}
                  </div>
                )}

                {groupedCatalogByMenuCategory
                  .filter(
                    (g) => selectedMenuGroupFilter === 'all' || g.id === selectedMenuGroupFilter
                  )
                  .map((group) => (
                    <section key={group.id} className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="font-display font-bold text-xs uppercase tracking-wide text-slate-700 inline-flex items-center gap-1.5">
                          <UtensilsCrossed className="w-3.5 h-3.5 text-green-600" />
                          <span>{group.label}</span>
                        </h3>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {group.items.map((item) => {
                          const pathInfo = getProductPathLabels(
                            item.productCategoryId,
                            item.productSubcategoryId
                          );
                          const prodCatLabel = pathInfo.category
                            ? getLocalizedName(pathInfo.category.name, language)
                            : '';
                          const prodSubLabel = pathInfo.subcategory
                            ? getLocalizedName(pathInfo.subcategory.name, language)
                            : '';

                          return (
                            <div
                              key={item.id}
                              className="rounded-2xl bg-white border border-slate-200 p-3 flex gap-3"
                            >
                              <div className="w-18 h-18 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                                <SafeImage src={item.image} alt={item.name} />
                              </div>
                              <div className="min-w-0 flex-1 flex flex-col justify-between">
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="font-display font-bold text-xs text-slate-900">
                                      {item.name}
                                    </p>
                                    <span className="font-display font-bold text-xs text-green-700 tabular-nums shrink-0">
                                      ${item.price.toFixed(2)}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                                    {item.description || 'Freshly prepared to order.'}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between gap-2 mt-1.5 text-[10px]">
                                  <span className="text-slate-500 font-medium truncate">
                                    {prodCatLabel}
                                    {prodSubLabel ? ` · ${prodSubLabel}` : ''}
                                  </span>
                                  {!item.available ? (
                                    <span className="text-rose-600 font-semibold shrink-0">
                                      Sold out
                                    </span>
                                  ) : (
                                    <span className="text-emerald-700 font-semibold shrink-0">
                                      {item.itemType}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
              </>
            ) : activeMenuItems.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
                No menu items listed yet.
              </div>
            ) : (
              activeMenuItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-slate-200 p-3 flex gap-3"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <SafeImage src={item.image} alt={item.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display font-bold text-xs text-slate-900">
                        {item.name}
                      </p>
                      <span className="font-display font-bold text-xs text-green-700 tabular-nums shrink-0">
                        ${item.price.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                      {item.description}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1 inline-flex items-center gap-1">
                      <UtensilsCrossed className="w-3 h-3" />
                      <span>{item.menuCategory}</span>
                      {!item.available && <span className="text-rose-600 font-semibold">· Sold out</span>}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* REVIEWS TAB */}
        {activeTab === 'reviews' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="w-full py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t(language, 'writeReview')}</span>
            </button>

            {approvedReviews.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
                No approved reviews yet. Be the first to review!
              </div>
            ) : (
              approvedReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{rev.userName}</p>
                      <p className="text-[10px] text-slate-400">{rev.createdAt}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReportReviewId(rev.id)}
                        aria-label="Report review"
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                  {rev.extractedKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {rev.extractedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-medium text-slate-600"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                  {rev.merchantReply && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs">
                      <p className="font-bold text-slate-800 text-[11px]">
                        Merchant Reply ({rev.merchantReplyAt ?? ''})
                      </p>
                      <p className="text-slate-600 mt-0.5">{rev.merchantReply}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* PHOTOS TAB */}
        {activeTab === 'photos' && (
          <div className="grid grid-cols-2 gap-2.5">
            {gallery.map((ph) => (
              <div
                key={ph.id}
                className="rounded-2xl overflow-hidden bg-white border border-slate-200"
              >
                <div className="h-32 bg-slate-100">
                  <SafeImage src={ph.url} alt={ph.caption} />
                </div>
                <p className="p-2 text-[11px] text-slate-600 line-clamp-1">{ph.caption}</p>
              </div>
            ))}
          </div>
        )}

        {/* SHOP VOUCHERS TAB */}
        {activeTab === 'vouchers' && (
          <div className="space-y-2.5">
            {shopVouchers.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{v.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {v.discountLabel} · Valid until {v.validUntil}
                  </p>
                </div>
                <StatusLabel status={v.status} />
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const v = claimShopVoucher(
                  merchant.id,
                  `10% Member Perk at ${merchant.name}`,
                  '10% OFF'
                );
                showToast(`Claimed shop voucher ${v.code}!`);
              }}
              className="w-full py-2.5 rounded-xl border border-green-600 text-green-700 hover:bg-green-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>Claim Free Member Shop Voucher</span>
            </button>
          </div>
        )}
      </div>

      {/* Navigate / Map Sheet */}
      {navigateOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Shop Directions"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                Navigate to {merchant.name}
              </h2>
              <button
                type="button"
                onClick={() => setNavigateOpen(false)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-slate-900">{merchant.address}</p>
              <p className="text-slate-600">
                {merchant.district}, {merchant.city} ({distKm.toFixed(1)} km away)
              </p>
              <p className="font-mono text-[11px] text-slate-500">
                GPS: {merchant.lat.toFixed(5)}, {merchant.lng.toFixed(5)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(`${merchant.lat}, ${merchant.lng}`);
                  showToast('Coordinates copied to clipboard.');
                }}
                className="py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Coords</span>
              </button>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 rounded-xl bg-green-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Open Maps</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {bookingOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'bookTable')}
        >
          <form
            onSubmit={handleSubmitBooking}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 border border-slate-200 shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {t(language, 'bookTable')} — {merchant.name}
              </h2>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bkError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {bkError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-xs font-semibold text-slate-700 space-y-1">
                <span>Date</span>
                <input
                  type="date"
                  required
                  value={bkDate}
                  onChange={(e) => setBkDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 space-y-1">
                <span>Time</span>
                <input
                  type="time"
                  required
                  value={bkTime}
                  onChange={(e) => setBkTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Guests</span>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={bkGuests}
                onChange={(e) => setBkGuests(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Contact Name</span>
              <input
                type="text"
                required
                value={bkName}
                onChange={(e) => setBkName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Phone Number</span>
              <input
                type="tel"
                required
                value={bkPhone}
                onChange={(e) => setBkPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Special Notes</span>
              <textarea
                rows={2}
                value={bkNotes}
                onChange={(e) => setBkNotes(e.target.value)}
                placeholder="Courtyard table, quiet corner..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs"
              />
            </label>

            <button
              type="submit"
              disabled={bkLoading}
              className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
            >
              {bkLoading ? 'Sending...' : 'Confirm Booking Request'}
            </button>
          </form>
        </div>
      )}

      {/* Write Review Modal */}
      {reviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'writeReview')}
        >
          <form
            onSubmit={handleSubmitReview}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 border border-slate-200 shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {t(language, 'writeReview')}
              </h2>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {revError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {revError}
              </div>
            )}

            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-700">Rating</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRevRating(n)}
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer ${
                      revRating >= n
                        ? 'bg-amber-50 border-amber-300 text-amber-500'
                        : 'bg-white border-slate-200 text-slate-300'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${revRating >= n ? 'fill-amber-400' : ''}`} />
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Your Experience (min 10 characters)</span>
              <textarea
                rows={3}
                required
                minLength={10}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share helpful details for Phnom Penh & Cambodia locals..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs"
              />
            </label>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-700">Highlight Keywords</p>
              <div className="flex flex-wrap gap-1.5">
                {state.reviewTags
                  .filter((rt) => rt.status === 'approved')
                  .slice(0, 8)
                  .map((rt) => {
                    const active = revKeywords.includes(rt.keyword);
                    return (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() =>
                          setRevKeywords((prev) =>
                            active
                              ? prev.filter((k) => k !== rt.keyword)
                              : [...prev, rt.keyword]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-green-600 border-green-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{getLocalizedName(rt.label, language)}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            <button
              type="submit"
              disabled={revLoading}
              className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
            >
              {revLoading ? 'Publishing...' : 'Publish Review'}
            </button>
          </form>
        </div>
      )}

      {/* Report Review Modal */}
      {reportReviewId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Report Review"
        >
          <form
            onSubmit={handleReportReviewSubmit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 border border-slate-200 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Report Review</span>
              </h2>
              <button
                type="button"
                onClick={() => setReportReviewId(null)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={3}
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Explain why this review should be reviewed by moderators..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
            >
              Submit Report
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
