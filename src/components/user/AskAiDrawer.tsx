import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  MapPin,
  Package,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getMerchantDistanceKm, runAskAiDiscovery } from '../../logic/topgoEngine';
import { apiRequest } from '../../services/platformApi';
import { GroupDeal, Merchant, Product } from '../../types/topgo';
import { SafeImage } from '../shared/TopGoBrand';

const SUGGESTED_PROMPTS = [
  'Quiet coffee with ABA Pay under $15',
  'Best Khmer dinner good for groups with outdoor seating',
  'Spa open late after 22:00',
  'Top value dishes or drinks under $10',
];

interface AiDiscoverResponse {
  summary: string;
  matchedFilters: string[];
  recommendedMerchants: { merchantId: string; reason: string }[];
  recommendedProducts?: { productId: string; reason: string }[];
  matchingDealIds?: string[];
  model: string;
}

interface ResolvedAiView {
  mode: 'gemini' | 'catalog_fallback';
  modelLabel: string;
  summary: string;
  matchedFilters: string[];
  recommendedMerchants: { merchant: Merchant; reason: string }[];
  recommendedProducts: { product: Product; reason: string }[];
  matchingDeals: GroupDeal[];
}

export const AskAiDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelectMerchant: (merchantId: string) => void;
  onSelectProduct?: (productId: string) => void;
  onOpenDeal: (dealId: string) => void;
}> = ({ open, onClose, onSelectMerchant, onSelectProduct, onOpenDeal }) => {
  const { state, language, selectedCity, userCoordinates } = useTopGo();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [result, setResult] = useState<ResolvedAiView | null>(null);

  if (!open) return null;

  const handleAsk = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setLoading(true);
    setErrorMsg(null);
    setErrorCode(null);

    const res = await apiRequest<AiDiscoverResponse>('/api/app/ai/discover', {
      method: 'POST',
      body: {
        query: trimmed,
        language,
        city: selectedCity,
        userCoords: userCoordinates ? { lat: userCoordinates.lat, lng: userCoordinates.lng } : null,
      },
    });
    setLoading(false);

    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'AI discovery request failed.');
      setErrorCode(res.code ?? null);
      setResult(null);
      return;
    }

    const activeMerchantMap = new Map(
      state.merchants.filter((m) => m.status === 'active').map((m) => [m.id, m])
    );
    const publishedProductMap = new Map(
      state.products.filter((p) => p.status === 'published').map((p) => [p.id, p])
    );
    const activeDealMap = new Map(
      state.groupDeals.filter((d) => d.status === 'active').map((d) => [d.id, d])
    );

    setResult({
      mode: 'gemini',
      modelLabel: res.data.model,
      summary: res.data.summary,
      matchedFilters: res.data.matchedFilters ?? [],
      recommendedMerchants: (res.data.recommendedMerchants ?? [])
        .map((item) => {
          const m = activeMerchantMap.get(item.merchantId);
          return m ? { merchant: m, reason: item.reason } : null;
        })
        .filter((x): x is { merchant: Merchant; reason: string } => Boolean(x)),
      recommendedProducts: (res.data.recommendedProducts ?? [])
        .map((item) => {
          const p = publishedProductMap.get(item.productId);
          return p ? { product: p, reason: item.reason } : null;
        })
        .filter((x): x is { product: Product; reason: string } => Boolean(x)),
      matchingDeals: (res.data.matchingDealIds ?? [])
        .map((id) => activeDealMap.get(id))
        .filter((d): d is GroupDeal => Boolean(d)),
    });
  };

  const handleCatalogFilterFallback = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const res = runAskAiDiscovery({
      query: trimmed,
      merchants: state.merchants,
      categories: state.categories,
      subcategories: state.subcategories,
      merchantTags: state.merchantTags,
      paymentMethods: state.paymentMethods,
      deals: state.groupDeals,
      reviews: state.reviews,
      reviewTags: state.reviewTags,
      minReviewTagThreshold: state.recommendationSettings.minReviewTagThreshold,
      lang: language,
    });
    setErrorMsg(null);
    setErrorCode(null);
    setResult({
      mode: 'catalog_fallback',
      modelLabel: 'Structured Catalog Filter (Non-AI)',
      summary: res.summary,
      matchedFilters: res.matchedFilters,
      recommendedMerchants: res.recommendedMerchants,
      recommendedProducts: [],
      matchingDeals: res.matchingDeals,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Ask TopGo AI"
    >
      <div className="bg-white w-full max-w-md h-[88vh] sm:h-[82vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-slate-900 text-base">
                Ask TopGo AI
              </h2>
              <p className="text-[11px] text-slate-500">
                Natural-language discovery grounded in live shops, products & deals
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask AI drawer"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk(query);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. quiet coffee with ABA Pay under $15..."
                aria-label="Ask AI what you are looking for"
                className="w-full h-11 pl-10 pr-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="h-11 px-4 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Ask'}
            </button>
          </form>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">Try a quick prompt</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void handleAsk(p)}
                  className="text-left text-xs font-medium text-slate-700 bg-slate-100 hover:bg-green-50 hover:text-green-800 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-amber-900">
                    {errorCode === 'AI_NOT_CONFIGURED'
                      ? 'Gemini AI Service Not Configured'
                      : 'AI Request Unavailable'}
                  </p>
                  <p className="text-xs text-amber-800 leading-relaxed">{errorMsg}</p>
                </div>
              </div>
              {query.trim() && (
                <button
                  type="button"
                  onClick={handleCatalogFilterFallback}
                  className="w-full py-2 px-3 rounded-xl bg-white border border-amber-300 hover:bg-amber-100/60 text-xs font-semibold text-amber-900 cursor-pointer"
                >
                  Use Structured Catalog Filter (Non-AI)
                </button>
              )}
            </div>
          )}

          {result && (
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-green-700">
                    {result.mode === 'gemini' ? `Gemini (${result.modelLabel})` : result.modelLabel}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800 leading-relaxed">
                  {result.summary}
                </p>
                {result.matchedFilters.length > 0 && (
                  <p className="text-xs text-slate-500">
                    Matched criteria: {result.matchedFilters.join(' · ')}
                  </p>
                )}
              </div>

              {result.recommendedMerchants.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-500">
                    Recommended Shops
                  </h3>
                  {result.recommendedMerchants.map(({ merchant, reason }) => {
                    const cover =
                      merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
                      merchant.photos[0]?.url;
                    const distKm = getMerchantDistanceKm(merchant, userCoordinates);
                    return (
                      <button
                        key={merchant.id}
                        type="button"
                        onClick={() => {
                          onSelectMerchant(merchant.id);
                          onClose();
                        }}
                        className="w-full text-left flex gap-3 p-3 rounded-2xl border border-slate-200 hover:border-green-500 hover:bg-green-50/30 transition-colors cursor-pointer"
                      >
                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                          <SafeImage src={cover} alt={merchant.name} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-display font-bold text-slate-900 text-sm truncate">
                              {merchant.name}
                            </h4>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {merchant.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="text-xs text-green-700 font-medium mt-0.5 line-clamp-2">{reason}</p>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{merchant.district}</span>
                            <span aria-hidden="true">·</span>
                            <span>{distKm.toFixed(1)} km</span>
                            <span aria-hidden="true">·</span>
                            <span>~${merchant.avgPriceUsd}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {result.recommendedProducts.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-500">
                    Matching Products
                  </h3>
                  {result.recommendedProducts.map(({ product, reason }) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        if (onSelectProduct) onSelectProduct(product.id);
                        else onSelectMerchant(product.merchantId);
                        onClose();
                      }}
                      className="w-full text-left flex items-center gap-3 p-3 rounded-2xl border border-slate-200 hover:border-green-500 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                        <SafeImage src={product.images[0]} alt={product.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm text-slate-900 truncate inline-flex items-center gap-1.5">
                            <Package className="w-3.5 h-3.5 text-green-600 shrink-0" />
                            <span className="truncate">{product.name}</span>
                          </p>
                          <span className="font-display font-bold text-green-700 text-sm tabular-nums shrink-0">
                            ${product.price.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{reason}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {result.matchingDeals.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500">
                    Related Deals
                  </h3>
                  {result.matchingDeals.map((deal) => (
                    <button
                      key={deal.id}
                      type="button"
                      onClick={() => {
                        onOpenDeal(deal.id);
                        onClose();
                      }}
                      className="w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-green-50 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {deal.title}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          ${deal.dealPrice} (was ${deal.originalPrice}) · Valid until {deal.validTo}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-green-700 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
