import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Package,
  Star,
  Store,
  Tag,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import { getMerchantDistanceKm } from '../../logic/topgoEngine';
import { SafeImage } from '../shared/TopGoBrand';

export const UserProductDetail: React.FC<{
  productId: string;
  onBack: () => void;
  onOpenMerchant: (merchantId: string) => void;
  onOpenProduct: (productId: string) => void;
  onOpenDeal: (dealId: string) => void;
}> = ({ productId, onBack, onOpenMerchant, onOpenProduct, onOpenDeal }) => {
  const { state, language, userCoordinates } = useTopGo();
  const [imgIdx, setImgIdx] = useState(0);

  const product = useMemo(
    () => state.products.find((p) => p.id === productId && p.status === 'published'),
    [state.products, productId]
  );

  const merchant = useMemo(
    () => (product ? state.merchants.find((m) => m.id === product.merchantId && m.status === 'active') : undefined),
    [state.merchants, product]
  );

  const productCat = useMemo(
    () => (product ? state.productCategories.find((c) => c.id === product.productCategoryId) : undefined),
    [state.productCategories, product]
  );

  const productSub = useMemo(
    () =>
      product?.productSubcategoryId
        ? state.productSubcategories.find((s) => s.id === product.productSubcategoryId)
        : undefined,
    [state.productSubcategories, product]
  );

  const relatedDeals = useMemo(() => {
    if (!merchant) return [];
    return state.groupDeals.filter(
      (d) => d.merchantId === merchant.id && d.status === 'active' && d.stock > 0
    );
  }, [state.groupDeals, merchant]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return state.products.filter(
      (p) =>
        p.id !== product.id &&
        p.status === 'published' &&
        (p.merchantId === product.merchantId || p.productCategoryId === product.productCategoryId)
    );
  }, [state.products, product]);

  if (!product || !merchant) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700">
          This product is unavailable or pending review.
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

  const images = product.images.length > 0 ? product.images : [''];
  const currentImg = images[imgIdx % images.length];
  const distKm = getMerchantDistanceKm(merchant, userCoordinates);
  const inStock = product.stock === undefined || product.stock > 0;

  return (
    <div className="pb-6">
      {/* Sticky Top Navigation */}
      <div className="px-3.5 py-2.5 flex items-center justify-between bg-white border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-xs font-semibold text-slate-500 truncate max-w-[200px]">
          {productCat ? getLocalizedName(productCat.name, language) : t(language, 'products')}
        </span>
      </div>

      {/* Product Image Carousel */}
      <div className="relative h-64 bg-slate-100">
        <SafeImage src={currentImg} alt={product.name} fallbackTitle={product.name} />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setImgIdx((i) => (i - 1 + images.length) % images.length)}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setImgIdx((i) => (i + 1) % images.length)}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      <div className="px-3.5 pt-4 space-y-4">
        {/* Product Header & Pricing */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {productCat && (
              <span className="px-2 py-0.5 rounded-md bg-green-50 text-green-700 text-[11px] font-semibold">
                {getLocalizedName(productCat.name, language)}
              </span>
            )}
            {productSub && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                {getLocalizedName(productSub.name, language)}
              </span>
            )}
          </div>

          <h1 className="font-display font-extrabold text-lg text-slate-900 leading-snug">
            {product.name}
          </h1>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="font-display font-extrabold text-2xl text-green-700">
                ${product.price.toFixed(2)}
              </span>
              <span className="text-xs text-slate-500">{product.currency || 'USD'}</span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                inStock
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {inStock
                ? product.stock !== undefined
                  ? `Available (${product.stock} in stock)`
                  : 'Available'
                : 'Out of Stock'}
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed pt-1">{product.description}</p>
          {product.sku && (
            <p className="text-[11px] font-mono text-slate-400">SKU: {product.sku}</p>
          )}
        </div>

        {/* Linked Merchant Card */}
        <button
          type="button"
          onClick={() => onOpenMerchant(merchant.id)}
          className="w-full text-left rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-green-500 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
              <SafeImage
                src={
                  merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
                  merchant.photos[0]?.url
                }
                alt={merchant.name}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <p className="font-display font-bold text-sm text-slate-900 truncate">
                  {merchant.name}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 tabular-nums">
                <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {merchant.rating.toFixed(1)}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" />
                  {distKm.toFixed(1)} km
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <Clock className="w-3 h-3" />
                  {merchant.isOpenNow ? t(language, 'openNow') : t(language, 'closed')}
                </span>
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-green-700 shrink-0">Visit Shop →</span>
        </button>

        {/* Active Deals from Same Shop */}
        {relatedDeals.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-orange-500" />
              <span>Available Deals at {merchant.name}</span>
            </h2>
            {relatedDeals.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onOpenDeal(d.id)}
                className="w-full text-left rounded-2xl bg-orange-50/70 border border-orange-200 p-3 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{d.title}</p>
                  <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                    ${d.dealPrice} (was ${d.originalPrice}) · {d.stock} left
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-orange-500 text-white text-[11px] font-bold shrink-0">
                  View Deal
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Related Published Products */}
        {relatedProducts.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-green-600" />
              <span>Related Published Products</span>
            </h2>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {relatedProducts.map((rp) => (
                <button
                  key={rp.id}
                  type="button"
                  onClick={() => onOpenProduct(rp.id)}
                  className="w-40 shrink-0 rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer"
                >
                  <div className="h-24 bg-slate-100">
                    <SafeImage src={rp.images[0]} alt={rp.name} />
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-bold text-slate-900 line-clamp-1">{rp.name}</p>
                    <p className="text-xs font-bold text-green-700 tabular-nums mt-1">
                      ${rp.price.toFixed(2)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
