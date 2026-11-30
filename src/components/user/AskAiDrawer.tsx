import React, { useState } from 'react';
import { ArrowRight, MapPin, Search, Sparkles, Star, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { runAskAiDiscovery, AskAiResult } from '../../logic/topgoEngine';
import { SafeImage } from '../shared/TopGoBrand';

const SUGGESTED_PROMPTS = [
  'Quiet coffee with ABA Pay under $15',
  'Best Khmer dinner good for groups with outdoor seating',
  'Spa open late after 22:00',
  'Riverside seafood with Bakong payment',
];

export const AskAiDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelectMerchant: (merchantId: string) => void;
  onOpenDeal: (dealId: string) => void;
}> = ({ open, onClose, onSelectMerchant, onOpenDeal }) => {
  const { state, language } = useTopGo();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<AskAiResult | null>(null);

  if (!open) return null;

  const handleAsk = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setQuery(trimmed);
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
    setResult(res);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Ask TopGo AI"
    >
      <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-green-50 text-green-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-slate-900 text-base">
                Ask TopGo AI
              </h2>
              <p className="text-xs text-slate-500">
                Natural-language local discovery across live shops & deals
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask AI drawer"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(query);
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
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask
            </button>
          </form>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-2.5">Try a quick prompt</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleAsk(p)}
                  className="text-left text-xs font-medium text-slate-700 bg-slate-100 hover:bg-green-50 hover:text-green-800 px-3 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {result && (
            <div className="space-y-5 pt-2 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-800 leading-relaxed">
                  {result.summary}
                </p>
                {result.matchedFilters.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1.5">
                    Matched criteria: {result.matchedFilters.join(' · ')}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">
                  Recommended Shops
                </h3>
                {result.recommendedMerchants.map(({ merchant, reason }) => {
                  const cover =
                    merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
                    merchant.photos[0]?.url;
                  return (
                    <button
                      key={merchant.id}
                      type="button"
                      onClick={() => {
                        onSelectMerchant(merchant.id);
                        onClose();
                      }}
                      className="w-full text-left flex gap-3.5 p-3 rounded-xl border border-slate-200 hover:border-green-500 hover:bg-green-50/30 transition-colors cursor-pointer"
                    >
                      <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-slate-100">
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
                        <p className="text-xs text-green-700 font-medium mt-1">{reason}</p>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1.5 tabular-nums">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{merchant.district}</span>
                          <span aria-hidden="true">·</span>
                          <span>{merchant.distanceKm.toFixed(1)} km</span>
                          <span aria-hidden="true">·</span>
                          <span>~${merchant.avgPriceUsd}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {result.matchingDeals.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-500">
                    Related Group Deals
                  </h3>
                  {result.matchingDeals.map((deal) => (
                    <button
                      key={deal.id}
                      type="button"
                      onClick={() => {
                        onOpenDeal(deal.id);
                        onClose();
                      }}
                      className="w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 hover:bg-green-50 transition-colors cursor-pointer"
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
