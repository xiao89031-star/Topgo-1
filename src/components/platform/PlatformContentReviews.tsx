import React, { useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { generateWhyThisSummary } from '../../logic/topgoEngine';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

export const PlatformContentReviews: React.FC<{
  subSection: 'content_audit' | 'content_reviews' | 'content_review_tags' | 'content_ai_summary';
}> = ({ subSection }) => {
  const {
    state,
    moderateReview,
    updateReviewTagStatus,
    updateMerchantPhoto,
    updateMerchantProfile,
    showToast,
  } = useTopGo();

  const [reviewFilter, setReviewFilter] = useState<'all' | 'reported' | 'approved' | 'hidden'>('all');
  const [editingAiMerchantId, setEditingAiMerchantId] = useState<string | null>(null);
  const [aiOverrideText, setAiOverrideText] = useState('');

  // ===================== 1. CONTENT AUDIT =====================
  if (subSection === 'content_audit') {
    const pendingPhotos = state.merchants.flatMap((m) =>
      m.photos
        .filter((p) => p.approvalStatus === 'pending')
        .map((p) => ({ merchant: m, photo: p }))
    );
    const reportedReviews = state.reviews.filter((r) => r.status === 'reported');

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Content Audit</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review pending merchant photo uploads and flagged community content
          </p>
        </div>

        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Pending Merchant Photo Approvals ({pendingPhotos.length})
          </h2>
          {pendingPhotos.length === 0 ? (
            <p className="text-xs text-slate-500">All merchant photos have been audited.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingPhotos.map(({ merchant, photo }) => (
                <div
                  key={photo.id}
                  className="rounded-xl border border-slate-200 overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-100">
                    <SafeImage src={photo.url} alt={photo.caption} />
                  </div>
                  <div className="p-3.5 space-y-2 text-xs">
                    <p className="font-semibold text-slate-900">{merchant.name}</p>
                    <p className="text-slate-600">{photo.caption}</p>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          updateMerchantPhoto(merchant.id, photo.id, {
                            approvalStatus: 'approved',
                          });
                          showToast(`Approved photo for ${merchant.name}.`);
                        }}
                        className="flex-1 py-1.5 bg-orange-500 text-white rounded-md font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateMerchantPhoto(merchant.id, photo.id, {
                            approvalStatus: 'rejected',
                          });
                          showToast(`Rejected photo for ${merchant.name}.`);
                        }}
                        className="flex-1 py-1.5 border border-slate-300 text-slate-700 rounded-md font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Reported Reviews Queue ({reportedReviews.length})
          </h2>
          {reportedReviews.length === 0 ? (
            <p className="text-xs text-slate-500">No reported reviews awaiting moderation.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reportedReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-900">
                      {rev.userName} on{' '}
                      {state.merchants.find((m) => m.id === rev.merchantId)?.name}
                    </p>
                    <p className="text-slate-700">"{rev.comment}"</p>
                    <p className="text-rose-600 font-medium">
                      Reason: {rev.reportedReason || 'Flagged by user'}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        moderateReview(rev.id, 'approved');
                        showToast('Review restored to approved.');
                      }}
                      className="px-3 py-1.5 border border-slate-300 rounded-md font-semibold cursor-pointer"
                    >
                      Keep Public
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        moderateReview(rev.id, 'hidden');
                        showToast('Reported review hidden from User Side.');
                      }}
                      className="px-3 py-1.5 bg-rose-600 text-white rounded-md font-semibold cursor-pointer"
                    >
                      Hide Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ===================== 2. REVIEW MANAGEMENT =====================
  if (subSection === 'content_reviews') {
    const filtered = state.reviews.filter(
      (r) => reviewFilter === 'all' || r.status === reviewFilter
    );
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Review Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Moderate customer reviews across all shops (hiding a review automatically recalculates Review Tags)
            </p>
          </div>
          <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start">
            {(['all', 'reported', 'approved', 'hidden'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setReviewFilter(st)}
                className={`px-3 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                  reviewFilter === st ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Reviewer & Shop</th>
                  <th className="px-4 py-3 font-semibold">Rating</th>
                  <th className="px-4 py-3 font-semibold">Comment & Keywords</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rev) => (
                  <tr key={rev.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{rev.userName}</p>
                      <p className="text-slate-500">
                        {state.merchants.find((m) => m.id === rev.merchantId)?.name} ·{' '}
                        {rev.createdAt}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}.0
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <p className="text-slate-800 line-clamp-2">{rev.comment}</p>
                      {rev.extractedKeywords.length > 0 && (
                        <p className="text-slate-400 mt-0.5">
                          Tags: {rev.extractedKeywords.join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={rev.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {rev.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              moderateReview(rev.id, 'approved');
                              showToast('Review approved.');
                            }}
                            className="px-2.5 py-1 rounded bg-orange-500 text-white font-medium cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {rev.status !== 'hidden' && (
                          <button
                            type="button"
                            onClick={() => {
                              moderateReview(rev.id, 'hidden');
                              showToast('Review hidden from public view.');
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            Hide
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ===================== 3. REVIEW TAGS =====================
  if (subSection === 'content_review_tags') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Review Tags Moderation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatically extracted from approved user reviews — approve or disable keywords before public display
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Keyword</th>
                <th className="px-4 py-3 font-semibold">Language</th>
                <th className="px-4 py-3 font-semibold text-right">Live Mentions</th>
                <th className="px-4 py-3 font-semibold">Sentiment</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.reviewTags.map((rt) => (
                <tr key={rt.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{rt.keyword}</td>
                  <td className="px-4 py-3 uppercase text-slate-500">{rt.language}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                    {rt.mentionCount}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={rt.sentiment} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={rt.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateReviewTagStatus(rt.id, 'approved')}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => updateReviewTagStatus(rt.id, 'disabled')}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        Disable
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ===================== 4. AI REVIEW SUMMARY =====================
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          AI Review Summary (Why This)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Control visibility and editorial overrides for the "Why This" summary box shown on User Side Shop Detail pages
        </p>
      </div>

      <div className="space-y-3">
        {state.merchants
          .filter((m) => m.status === 'active')
          .map((m) => {
            const generated = generateWhyThisSummary(
              m,
              state.reviews,
              state.reviewTags,
              state.recommendationSettings.minReviewTagThreshold
            );
            const isEditing = editingAiMerchantId === m.id;
            return (
              <div
                key={m.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-orange-600" />
                    <h2 className="font-display font-bold text-slate-900 text-sm">
                      {m.name}
                    </h2>
                    <StatusLabel status={m.aiSummaryEnabled ? 'active' : 'inactive'} />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateMerchantProfile(
                          m.id,
                          { aiSummaryEnabled: !m.aiSummaryEnabled },
                          'Platform CMS'
                        );
                        showToast(`AI Summary ${m.aiSummaryEnabled ? 'hidden' : 'enabled'} for ${m.name}.`);
                      }}
                      className="px-3 py-1 rounded border border-slate-200 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                    >
                      {m.aiSummaryEnabled ? 'Disable on Shop Page' : 'Enable on Shop Page'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAiMerchantId(m.id);
                        setAiOverrideText(m.aiSummaryOverride || generated);
                      }}
                      className="px-3 py-1 rounded bg-orange-500 text-white text-xs font-medium cursor-pointer"
                    >
                      Edit Summary
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={aiOverrideText}
                      onChange={(e) => setAiOverrideText(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateMerchantProfile(
                            m.id,
                            { aiSummaryOverride: aiOverrideText },
                            'Platform CMS'
                          );
                          setEditingAiMerchantId(null);
                          showToast('AI summary override saved.');
                        }}
                        className="px-3 py-1.5 bg-orange-500 text-white text-xs font-semibold rounded-md cursor-pointer"
                      >
                        Save Override
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateMerchantProfile(
                            m.id,
                            { aiSummaryOverride: '' },
                            'Platform CMS'
                          );
                          setEditingAiMerchantId(null);
                          showToast('Reverted to auto-synthesized summary.');
                        }}
                        className="px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-md cursor-pointer"
                      >
                        Reset to Auto-Generated
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingAiMerchantId(null)}
                        className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg">
                    {generated}
                  </p>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
