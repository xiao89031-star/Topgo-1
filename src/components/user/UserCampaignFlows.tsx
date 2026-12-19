import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Gift,
  ImagePlus,
  MapPin,
  MessageSquare,
  QrCode,
  Send,
  Share2,
  Sparkles,
  Store,
  Ticket,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { CAMPAIGN_IMAGES } from '../../data/campaignRewardsSeed';
import { SafeImage } from '../shared/TopGoBrand';

const GALLERY_MEDIA_SAMPLES = [
  { label: 'Latte Art', url: CAMPAIGN_IMAGES.icedLatte },
  { label: 'Khmer Dish', url: CAMPAIGN_IMAGES.khmerDish },
  { label: 'Pastry Box', url: CAMPAIGN_IMAGES.pastryBox },
  { label: 'Spa Ritual', url: CAMPAIGN_IMAGES.spaCompress },
];

// ============================================================================
// GREEN MOBILE BOOST RANK SHEET
// ============================================================================

export const UserBoostRankSheet: React.FC<{
  campaignId: string | null;
  onClose: () => void;
  onOpenEarnScores: () => void;
}> = ({ campaignId, onClose, onOpenEarnScores }) => {
  const {
    campaigns,
    currentUser,
    getUserParticipation,
    getCampaignLeaderboard,
    boostCampaignRank,
  } = useCampaignRewards();

  const [boostAmount, setBoostAmount] = useState<string>('50');
  const [errorMsg, setErrorMsg] = useState('');

  if (!campaignId) return null;
  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) return null;

  const leaderboard = getCampaignLeaderboard(campaign.id);
  const myParticipation = getUserParticipation(campaign.id);
  const myEntry = leaderboard.find((e) => e.userId === currentUser.id);
  const numericAmount = Math.max(0, Number(boostAmount) || 0);
  const projectedTotal = (myParticipation?.scoreInvested ?? 0) + numericAmount;

  let projectedRank =
    leaderboard.filter(
      (e) => e.userId !== currentUser.id && e.scoreInvested > projectedTotal
    ).length + 1;
  if (numericAmount === 0 && myEntry) projectedRank = myEntry.rank;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = boostCampaignRank(campaign.id, numericAmount);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Boost Campaign Rank"
    >
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-green-700">Boost Rank</p>
            <h3 className="font-display font-bold text-slate-900 text-base leading-snug">
              {campaign.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close boost dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <div>
            <p className="text-[11px] text-slate-500">Available</p>
            <p className="font-mono font-bold text-sm text-slate-900 tabular-nums">
              {currentUser.availableScore}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Current Rank</p>
            <p className="font-mono font-bold text-sm text-slate-900 tabular-nums">
              {myEntry ? `#${myEntry.rank}` : 'Unranked'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Projected</p>
            <p className="font-mono font-bold text-sm text-green-700 tabular-nums">
              #{projectedRank}
            </p>
          </div>
        </div>

        <form onSubmit={handleConfirm} className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {[10, 25, 50, 100, 200].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setBoostAmount(String(preset));
                }}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                  Number(boostAmount) === preset
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                +{preset} Score
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Custom Score Amount
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, currentUser.availableScore)}
              value={boostAmount}
              onChange={(e) => {
                setErrorMsg('');
                setBoostAmount(e.target.value);
              }}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 font-mono font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEarnScores();
                }}
                className="font-bold underline shrink-0 cursor-pointer"
              >
                Earn Scores
              </button>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <TrendingUp className="w-4 h-4" />
              <span>Confirm Boost</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// CAMPAIGN DETAIL VIEW (Get Free, Boost Rank, Rank Rewards, Random Draw, Leaderboard, Comments + Media Upload)
// ============================================================================

export const UserCampaignDetailView: React.FC<{
  campaignId: string;
  onBack: () => void;
  onOpenLeaderboard: (campaignId: string) => void;
  onOpenBoost: (campaignId: string) => void;
  onOpenEarnScores: () => void;
  onOpenMerchantShop?: (merchantId: string) => void;
}> = ({
  campaignId,
  onBack,
  onOpenLeaderboard,
  onOpenBoost,
  onOpenEarnScores,
  onOpenMerchantShop,
}) => {
  const {
    campaigns,
    comments,
    currentUser,
    commentSettings,
    scoreRules,
    couponSettings,
    cooldownSecondsLeft,
    cooldownSettings,
    getUserParticipation,
    getCampaignLeaderboard,
    getUserCampaignCommentStats,
    joinCampaign,
    postCampaignComment,
    claimHourlyScore,
  } = useCampaignRewards();

  const [commentType, setCommentType] = useState<'text' | 'photo'>('text');
  const [commentText, setCommentText] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<string>(GALLERY_MEDIA_SAMPLES[0].url);
  const [uploadedPreviewName, setUploadedPreviewName] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const campaign = campaigns.find((c) => c.id === campaignId);
  const campaignComments = useMemo(
    () => comments.filter((c) => c.campaignId === campaignId),
    [comments, campaignId]
  );

  if (!campaign) {
    return (
      <div className="p-4 space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
          Campaign not found or no longer active.
        </div>
      </div>
    );
  }

  const participation = getUserParticipation(campaign.id);
  const leaderboard = getCampaignLeaderboard(campaign.id);
  const myEntry = leaderboard.find((e) => e.userId === currentUser.id);
  const commentStats = getUserCampaignCommentStats(campaign.id);
  const rankTiers = campaign.prizeTiers.filter((t) => !t.isRandomReward);
  const randomTiers = campaign.prizeTiers.filter((t) => t.isRandomReward);

  const handleGetFree = () => {
    const res = joinCampaign(campaign.id);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.message });
    } else {
      setFeedback({ ok: true, text: 'Joined! Use Boost Rank anytime to climb higher.' });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setSelectedPhoto(objectUrl);
    setUploadedPreviewName(file.name);
    setCommentType('photo');
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = postCampaignComment({
      campaignId: campaign.id,
      commentType,
      content: commentText,
      photoUrl: commentType === 'photo' ? selectedPhoto : undefined,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setCommentText('');
      setUploadedPreviewName('');
    }
  };

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-xs font-bold text-emerald-700 tabular-nums">
          Balance: {currentUser.availableScore} Score
        </span>
      </div>

      {/* Hero Cover */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="relative h-48 bg-slate-100">
          <SafeImage src={campaign.coverImage} alt={campaign.title} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-green-600 text-white text-[10px] font-bold">
            {campaign.category}
          </div>
          <div className="absolute bottom-3 left-3.5 right-3.5 text-white space-y-1">
            <button
              type="button"
              onClick={() => onOpenMerchantShop?.(campaign.merchantId)}
              className="text-xs font-semibold text-emerald-200 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" />
              <span>{campaign.merchantName}</span>
            </button>
            <h1 className="font-display font-extrabold text-lg leading-snug">
              {campaign.title}
            </h1>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs text-slate-600 leading-relaxed">{campaign.description}</p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-green-600" />
              {campaign.shopDetails?.location || campaign.storeLocation}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-green-600" />
              {campaign.startDate} – {campaign.endDate}
            </span>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3 flex items-center justify-between text-xs">
            <div>
              <p className="text-[11px] text-emerald-800 font-medium">
                {participation ? 'Your Current Position' : 'Campaign Entry Cost'}
              </p>
              <p className="font-display font-extrabold text-emerald-900 text-sm tabular-nums mt-0.5">
                {participation
                  ? `Rank #${myEntry?.rank ?? '-'} · ${participation.scoreInvested} Score`
                  : `${campaign.entryScoreCost} Score to Join`}
              </p>
            </div>

            {participation ? (
              <button
                type="button"
                onClick={() => onOpenBoost(campaign.id)}
                className="min-h-[44px] px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <TrendingUp className="w-4 h-4" />
                <span>Boost Rank</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGetFree}
                className="min-h-[44px] px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Gift className="w-4 h-4" />
                <span>Get Free</span>
              </button>
            )}
          </div>

          {feedback && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-medium flex items-center justify-between gap-2 ${
                feedback.ok
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border border-rose-200 text-rose-700'
              }`}
            >
              <span>{feedback.text}</span>
              {!feedback.ok && (
                <button
                  type="button"
                  onClick={onOpenEarnScores}
                  className="font-bold underline shrink-0 cursor-pointer"
                >
                  Earn Score
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Hourly Score Quick Claim Bar */}
      {cooldownSettings.enabled && scoreRules.hourlyClaim.enabled && (
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">
                Hourly Score Bonus (+{scoreRules.hourlyClaim.amount})
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {cooldownSecondsLeft === 0
                  ? 'Ready to claim right now'
                  : `Next drop in ${Math.floor(cooldownSecondsLeft / 60)}m ${cooldownSecondsLeft % 60}s`}
              </p>
            </div>
          </div>
          {cooldownSecondsLeft === 0 ? (
            <button
              type="button"
              onClick={() => claimHourlyScore(campaign.id)}
              className="px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              Claim +{scoreRules.hourlyClaim.amount}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenEarnScores}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer shrink-0"
            >
              Earn More
            </button>
          )}
        </div>
      )}

      {/* Step 3 & Step 4 Rewards Breakdown */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-green-600" />
            <span>Rank Rewards &amp; Random Draw</span>
          </h2>
          <span className="text-[11px] text-slate-500">
            Valid {couponSettings.defaultValidityDays} days
          </span>
        </div>

        <div className="space-y-2">
          {rankTiers.map((tier) => (
            <div
              key={tier.id}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                <SafeImage src={tier.prizeImage} alt={tier.prizeName} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{tier.prizeName}</p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                  Rank {tier.rankFrom}–{tier.rankTo} · {tier.prizeQuantity} winners ·{' '}
                  {tier.rewardType}
                </p>
              </div>
            </div>
          ))}

          {randomTiers.map((tier) => (
            <div
              key={tier.id}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-emerald-100 shrink-0">
                <SafeImage src={tier.prizeImage} alt={tier.prizeName} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-emerald-950 truncate">{tier.prizeName}</p>
                <p className="text-[11px] text-emerald-700 tabular-nums mt-0.5">
                  Random Draw · {tier.randomWinnersCount ?? tier.prizeQuantity} lucky winners
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Leaderboard Preview */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Leaderboard ({leaderboard.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => onOpenLeaderboard(campaign.id)}
            className="text-xs font-bold text-green-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>View Full</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {leaderboard.slice(0, 4).map((entry) => {
            const isMe = entry.userId === currentUser.id;
            return (
              <div
                key={entry.userId}
                className={`py-2.5 flex items-center justify-between gap-2 text-xs ${
                  isMe ? 'font-bold text-emerald-900' : 'text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-center font-mono font-bold tabular-nums text-slate-900">
                    #{entry.rank}
                  </span>
                  <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center justify-center shrink-0">
                    {entry.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate">
                      {entry.userName} {isMe ? '(You)' : ''}
                    </p>
                    {entry.matchingTier && (
                      <p className="text-[10px] text-green-700 truncate">
                        {entry.matchingTier.prizeName}
                      </p>
                    )}
                  </div>
                </div>
                <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  {entry.scoreInvested} Score
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Comments & Media Upload (Rule 2: Configurable Daily N Limit) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-green-600" />
            <span>Comments ({campaignComments.length})</span>
          </h2>
          <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
            Daily Score Quota: {commentStats.todayRewardedComments}/{commentStats.dailyLimitN} today
          </span>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          Submit multiple comments anytime. Only your first{' '}
          <strong className="text-slate-700">{commentStats.dailyLimitN}</strong> eligible comment(s) per day earn Score (+{scoreRules.textComment.amount} text / +{scoreRules.photoComment.amount} photo), controlled by Platform Admin.
        </p>

        {commentSettings.commentsEnabled && (
          <form onSubmit={handleCommentSubmit} className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCommentType('text')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  commentType === 'text'
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Text Comment (+{scoreRules.textComment.amount})
              </button>
              <button
                type="button"
                onClick={() => setCommentType('photo')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  commentType === 'photo'
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Media Upload (+{scoreRules.photoComment.amount})</span>
              </button>
            </div>

            {commentType === 'photo' && (
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Upload photo or pick a sample snapshot
                  </span>
                  <label className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-green-700 inline-flex items-center gap-1 cursor-pointer hover:bg-green-50">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{uploadedPreviewName ? 'Change File' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {uploadedPreviewName && (
                  <p className="text-[11px] text-emerald-700 font-medium truncate">
                    Uploaded: {uploadedPreviewName}
                  </p>
                )}

                <div className="grid grid-cols-4 gap-2">
                  {GALLERY_MEDIA_SAMPLES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => {
                        setSelectedPhoto(img.url);
                        setUploadedPreviewName('');
                      }}
                      className={`rounded-xl overflow-hidden border-2 aspect-square cursor-pointer ${
                        selectedPhoto === img.url ? 'border-green-600' : 'border-slate-200'
                      }`}
                    >
                      <SafeImage src={img.url} alt={img.label} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share your experience or excitement..."
                className="flex-1 h-11 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-green-600"
              />
              <button
                type="submit"
                aria-label="Submit comment"
                className="min-h-[44px] px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {campaignComments.map((cmt) => (
            <div key={cmt.id} className="py-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center">
                    {cmt.userInitials}
                  </div>
                  <span className="font-bold text-slate-900">{cmt.userName}</span>
                </div>
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    cmt.scoreAwarded > 0 ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {cmt.scoreAwarded > 0 ? `+${cmt.scoreAwarded} Score` : '0 Score (Cap)'} ·{' '}
                  {cmt.createdAt.slice(5)}
                </span>
              </div>
              <p className="text-slate-700 leading-relaxed">{cmt.content}</p>
              {cmt.photoUrl && (
                <div className="w-32 h-24 rounded-xl overflow-hidden border border-slate-200 mt-1">
                  <SafeImage src={cmt.photoUrl} alt="User upload" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// STANDALONE LEADERBOARD VIEW
// ============================================================================

export const UserCampaignLeaderboardView: React.FC<{
  campaignId: string;
  onBack: () => void;
  onOpenBoost: (campaignId: string) => void;
}> = ({ campaignId, onBack, onOpenBoost }) => {
  const { campaigns, currentUser, rankingDrawSettings, getCampaignLeaderboard } =
    useCampaignRewards();
  const campaign = campaigns.find((c) => c.id === campaignId);
  const leaderboard = getCampaignLeaderboard(campaignId);
  const myEntry = leaderboard.find((e) => e.userId === currentUser.id);

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        {campaign && (
          <button
            type="button"
            onClick={() => onOpenBoost(campaign.id)}
            className="px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Boost Rank</span>
          </button>
        )}
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-4 space-y-2">
        <p className="text-[11px] text-emerald-100 font-semibold">Live Campaign Leaderboard</p>
        <h1 className="font-display font-extrabold text-base">{campaign?.title}</h1>
        <div className="flex items-center justify-between text-xs pt-1 tabular-nums">
          <span>
            Tie-Breaker: <strong>{rankingDrawSettings.tieBreakerRule}</strong>
          </span>
          <span>
            Your Rank: <strong>{myEntry ? `#${myEntry.rank}` : 'Not Joined'}</strong>
          </span>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
        {leaderboard.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No participants yet. Tap Get Free to become #1!
          </div>
        ) : (
          leaderboard.map((entry) => {
            const isMe = entry.userId === currentUser.id;
            return (
              <div
                key={entry.userId}
                className={`p-3.5 flex items-center justify-between gap-3 text-xs ${
                  isMe ? 'bg-emerald-50/70' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-xl font-mono font-bold text-xs flex items-center justify-center shrink-0 tabular-nums ${
                      entry.rank === 1
                        ? 'bg-amber-400 text-slate-900'
                        : entry.rank === 2
                        ? 'bg-slate-300 text-slate-900'
                        : entry.rank === 3
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {entry.userName} {isMe ? '(You)' : ''}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {entry.matchingTier
                        ? entry.matchingTier.prizeName
                        : 'Eligible for Random Draw'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono font-bold text-emerald-700 tabular-nums">
                    {entry.scoreInvested}
                  </p>
                  <p className="text-[10px] text-slate-400">Score</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// ============================================================================
// EARN SCORES & HOURLY CLAIM VIEW
// ============================================================================

export const UserEarnScoresView: React.FC<{
  onBack: () => void;
  onOpenInvite: () => void;
  onBrowseCampaigns: () => void;
}> = ({ onBack, onOpenInvite, onBrowseCampaigns }) => {
  const {
    currentUser,
    scoreRules,
    cooldownSettings,
    cooldownSecondsLeft,
    fastForwardCooldown,
    claimHourlyScore,
    getUserDailyCommentStats,
  } = useCampaignRewards();

  const dailyStats = getUserDailyCommentStats();
  const mins = Math.floor(cooldownSecondsLeft / 60);
  const secs = cooldownSecondsLeft % 60;

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <h1 className="font-display font-bold text-base text-slate-900">Earn Scores</h1>
      </div>

      {/* Balance + Hourly Drop Card */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-100">Available Score Wallet</p>
            <p className="font-display font-extrabold text-3xl tabular-nums mt-0.5">
              {currentUser.availableScore.toLocaleString()}
            </p>
          </div>
          <Coins className="w-8 h-8 text-emerald-200" />
        </div>

        <div className="rounded-2xl bg-white/15 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Hourly Score Claim</span>
            <span className="font-mono font-bold tabular-nums">
              +{scoreRules.hourlyClaim.amount} Score / {cooldownSettings.defaultCooldownMinutes}m
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono font-bold text-lg tabular-nums">
              {cooldownSecondsLeft === 0
                ? 'Ready to Claim'
                : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`}
            </span>
            <div className="flex items-center gap-2">
              {cooldownSecondsLeft > 0 && (
                <button
                  type="button"
                  onClick={fastForwardCooldown}
                  className="px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-[11px] font-semibold cursor-pointer"
                >
                  Demo Skip
                </button>
              )}
              <button
                type="button"
                disabled={cooldownSecondsLeft > 0 || !cooldownSettings.enabled}
                onClick={() => claimHourlyScore()}
                className="px-3.5 py-2 rounded-xl bg-white text-emerald-800 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                Claim Now
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Active Ways to Earn */}
      <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-900">Invite Friends</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Share referral link and earn when friends register
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenInvite}
            className="px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-bold shrink-0 cursor-pointer tabular-nums"
          >
            +{scoreRules.invitation.amount} Score
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-900">Text &amp; Photo Comments</p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              Daily Quota: {dailyStats.todayRewardedComments}/{dailyStats.dailyLimitN} rewarded comments used today
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseCampaigns}
            className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold shrink-0 cursor-pointer tabular-nums"
          >
            +{scoreRules.textComment.amount} / +{scoreRules.photoComment.amount}
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-900">New Member Registration</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Welcome Score bonus granted upon signup
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 tabular-nums">
            +{scoreRules.registration.amount}
          </span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// INVITE FRIENDS VIEW
// ============================================================================

export const UserInviteFriendsView: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const { currentUser, scoreRules, referralInvites, sendReferralInvite } =
    useCampaignRewards();
  const [friendName, setFriendName] = useState('');
  const [friendContact, setFriendContact] = useState('');
  const [copied, setCopied] = useState(false);

  const myInvites = referralInvites.filter((r) => r.referrerUserId === currentUser.id);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const res = sendReferralInvite(friendName, friendContact, true);
    if (res.ok) {
      setFriendName('');
      setFriendContact('');
    }
  };

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <h1 className="font-display font-bold text-base text-slate-900">Invite Friends</h1>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-100">Earn Per Joined Friend</p>
            <p className="font-display font-extrabold text-2xl tabular-nums mt-0.5">
              +{scoreRules.invitation.amount} Score
            </p>
          </div>
          <Users className="w-7 h-7 text-emerald-200" />
        </div>

        <div className="rounded-2xl bg-white/15 p-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase text-emerald-100 font-semibold">
              Your Referral Code
            </p>
            <p className="font-mono font-bold text-sm">{currentUser.referralCode}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(currentUser.referralCode);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            }}
            className="px-3 py-2 rounded-xl bg-white text-emerald-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={handleInvite}
        className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 text-xs"
      >
        <p className="font-display font-bold text-sm text-slate-900">
          Simulate Friend Registration
        </p>
        <input
          type="text"
          value={friendName}
          onChange={(e) => setFriendName(e.target.value)}
          placeholder="Friend's full name (e.g. Sokha Phan)"
          className="w-full h-10 px-3 rounded-xl border border-slate-200"
        />
        <input
          type="text"
          value={friendContact}
          onChange={(e) => setFriendContact(e.target.value)}
          placeholder="Phone or email"
          className="w-full h-10 px-3 rounded-xl border border-slate-200"
        />
        <button
          type="submit"
          className="w-full min-h-[44px] rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>Invite &amp; Credit +{scoreRules.invitation.amount} Score</span>
        </button>
      </form>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <h2 className="font-display font-bold text-sm text-slate-900">
          Referral History ({myInvites.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {myInvites.map((inv) => (
            <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900">{inv.friendName}</p>
                <p className="text-[11px] text-slate-500">
                  {inv.friendContact} · {inv.invitedAt}
                </p>
              </div>
              <span
                className={`font-semibold tabular-nums ${
                  inv.scoreAwarded > 0 ? 'text-emerald-700' : 'text-amber-600'
                }`}
              >
                {inv.scoreAwarded > 0 ? `+${inv.scoreAwarded} Score` : inv.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MY CAMPAIGNS VIEW
// ============================================================================

export const UserMyCampaignsView: React.FC<{
  onBack: () => void;
  onOpenCampaign: (campaignId: string) => void;
  onOpenBoost: (campaignId: string) => void;
}> = ({ onBack, onOpenCampaign, onOpenBoost }) => {
  const { campaigns, participations, currentUser, getCampaignLeaderboard } =
    useCampaignRewards();

  const myJoined = participations
    .filter((p) => p.userId === currentUser.id)
    .map((p) => {
      const camp = campaigns.find((c) => c.id === p.campaignId);
      const lb = camp ? getCampaignLeaderboard(camp.id) : [];
      const me = lb.find((e) => e.userId === currentUser.id);
      return { participation: p, campaign: camp, entry: me };
    })
    .filter((item): item is NonNullable<typeof item> & { campaign: NonNullable<typeof item.campaign> } => Boolean(item.campaign));

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <h1 className="font-display font-bold text-base text-slate-900">
          My Campaigns ({myJoined.length})
        </h1>
      </div>

      {myJoined.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
          You haven’t joined any campaigns yet. Tap Get Free on any live campaign!
        </div>
      ) : (
        <div className="space-y-3">
          {myJoined.map(({ campaign, participation, entry }) => (
            <div
              key={campaign.id}
              className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <SafeImage src={campaign.coverImage} alt={campaign.title} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-sm text-slate-900 truncate">
                    {campaign.title}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{campaign.merchantName}</p>
                  <div className="flex items-center gap-2 text-xs mt-1 tabular-nums">
                    <span className="font-bold text-emerald-700">
                      Rank #{entry?.rank ?? '-'}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono font-bold text-slate-800">
                      {participation.scoreInvested} Score
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onOpenCampaign(campaign.id)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Campaign Details
                </button>
                {campaign.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => onOpenBoost(campaign.id)}
                    className="flex-1 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Boost Rank
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MY SCORES VIEW
// ============================================================================

export const UserMyScoresView: React.FC<{
  onBack: () => void;
  onOpenEarnScores: () => void;
}> = ({ onBack, onOpenEarnScores }) => {
  const { currentUser, scoreTransactions } = useCampaignRewards();
  const myTxs = scoreTransactions.filter((t) => t.userId === currentUser.id);

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={onOpenEarnScores}
          className="px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
        >
          + Earn Score
        </button>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-5 space-y-3">
        <p className="text-xs text-emerald-100">My Score Balance</p>
        <p className="font-display font-extrabold text-3xl tabular-nums">
          {currentUser.availableScore.toLocaleString()} Score
        </p>
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/15 text-xs tabular-nums">
          <div>
            <p className="text-emerald-100 text-[11px]">Total Earned</p>
            <p className="font-mono font-bold text-sm">+{currentUser.lifetimeScoreEarned}</p>
          </div>
          <div>
            <p className="text-emerald-100 text-[11px]">Invested in Campaigns</p>
            <p className="font-mono font-bold text-sm">-{currentUser.lifetimeScoreUsed}</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
        <h2 className="font-display font-bold text-sm text-slate-900">
          Score Ledger ({myTxs.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {myTxs.map((tx) => (
            <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{tx.description}</p>
                <p className="text-[11px] text-slate-400">
                  {tx.type} · {tx.createdAt}
                </p>
              </div>
              <span
                className={`font-mono font-bold tabular-nums shrink-0 ${
                  tx.amount >= 0 ? 'text-emerald-700' : 'text-slate-700'
                }`}
              >
                {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MY COMMENTS VIEW
// ============================================================================

export const UserMyCommentsView: React.FC<{
  onBack: () => void;
  onOpenCampaign: (campaignId: string) => void;
}> = ({ onBack, onOpenCampaign }) => {
  const { comments, campaigns, currentUser, getUserDailyCommentStats } =
    useCampaignRewards();
  const myComments = comments.filter((c) => c.userId === currentUser.id);
  const dailyStats = getUserDailyCommentStats();

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-xs font-semibold text-emerald-700 tabular-nums">
          Today: {dailyStats.todayRewardedComments}/{dailyStats.dailyLimitN} rewarded
        </span>
      </div>

      <h1 className="font-display font-bold text-base text-slate-900">
        My Comments ({myComments.length})
      </h1>

      {myComments.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
          No campaign comments submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {myComments.map((cmt) => {
            const camp = campaigns.find((c) => c.id === cmt.campaignId);
            return (
              <div
                key={cmt.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenCampaign(cmt.campaignId)}
                    className="font-bold text-green-700 hover:underline truncate cursor-pointer text-left"
                  >
                    {camp?.title ?? cmt.campaignId}
                  </button>
                  <span
                    className={`font-mono font-bold tabular-nums shrink-0 ${
                      cmt.scoreAwarded > 0 ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {cmt.scoreAwarded > 0 ? `+${cmt.scoreAwarded} Score` : '0 Score (Cap)'}
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">{cmt.content}</p>
                {cmt.photoUrl && (
                  <div className="w-28 h-20 rounded-xl overflow-hidden border border-slate-200">
                    <SafeImage src={cmt.photoUrl} alt="Comment media" />
                  </div>
                )}
                <p className="text-[10px] text-slate-400">{cmt.createdAt}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MY REWARDS & COUPON REDEMPTION VIEWS
// ============================================================================

export const UserMyRewardsView: React.FC<{
  onBack: () => void;
  onOpenCoupon: (couponId: string) => void;
}> = ({ onBack, onOpenCoupon }) => {
  const { coupons, currentUser, couponSettings } = useCampaignRewards();
  const [filter, setFilter] = useState<'all' | 'available' | 'redeemed' | 'expired'>('all');

  const myCoupons = coupons.filter(
    (c) => c.userId === currentUser.id && (filter === 'all' || c.status === filter)
  );

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Global Validity: {couponSettings.defaultValidityDays} days
        </span>
      </div>

      <h1 className="font-display font-bold text-base text-slate-900">
        My Rewards &amp; Coupons
      </h1>

      <div className="grid grid-cols-4 gap-1 bg-slate-200/70 p-1 rounded-xl text-[11px] font-semibold">
        {(['all', 'available', 'redeemed', 'expired'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`py-1.5 rounded-lg capitalize cursor-pointer ${
              filter === tab ? 'bg-white text-green-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {myCoupons.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
          No rewards found in this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {myCoupons.map((cpn) => (
            <button
              key={cpn.id}
              type="button"
              onClick={() => onOpenCoupon(cpn.id)}
              className="w-full rounded-2xl bg-white border border-slate-200 p-3.5 text-left flex items-center gap-3 hover:border-green-500 cursor-pointer"
            >
              <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <SafeImage src={cpn.prizeImage} alt={cpn.prizeName} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display font-bold text-xs text-slate-900 truncate">
                    {cpn.prizeName}
                  </p>
                  <span
                    className={`text-[10px] font-bold uppercase shrink-0 ${
                      cpn.status === 'available'
                        ? 'text-emerald-700'
                        : cpn.status === 'redeemed'
                        ? 'text-slate-500'
                        : 'text-rose-600'
                    }`}
                  >
                    {cpn.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {cpn.merchantName}
                </p>
                <div className="flex items-center justify-between text-[11px] mt-1.5 tabular-nums">
                  <span className="font-mono font-bold text-slate-800">{cpn.code}</span>
                  <span className="text-slate-400">Expires {cpn.expiresAt}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const UserCouponRedemptionView: React.FC<{
  couponId: string;
  onBack: () => void;
}> = ({ couponId, onBack }) => {
  const { coupons, couponSettings } = useCampaignRewards();
  const cpn = coupons.find((c) => c.id === couponId) ?? coupons[0];

  if (!cpn) return null;

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <h1 className="font-display font-bold text-base text-slate-900">
          Coupon Redemption
        </h1>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-emerald-700 text-white p-5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-100">{cpn.merchantName}</span>
            <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-md bg-white/15">
              {cpn.status}
            </span>
          </div>
          <h2 className="font-display font-extrabold text-lg leading-snug">{cpn.prizeName}</h2>
          <p className="text-xs text-emerald-100">{cpn.storeLocation}</p>
        </div>

        <div className="p-5 flex flex-col items-center text-center space-y-3">
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50">
            <QrCode className="w-28 h-28 text-slate-900" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Show Code at Counter
            </p>
            <p className="font-mono font-extrabold text-xl text-slate-900 tracking-wide mt-0.5">
              {cpn.code}
            </p>
          </div>

          <div className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-3 text-left text-xs space-y-1.5 tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-500">Campaign</span>
              <span className="font-semibold text-slate-900 truncate max-w-[180px]">
                {cpn.campaignTitle}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Issued Date</span>
              <span className="font-mono text-slate-800">{cpn.issuedAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Global Validity Expiry</span>
              <span className="font-mono font-bold text-slate-900">{cpn.expiresAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Redemption Policy</span>
              <span className="text-slate-800">
                {couponSettings.oneTimeRedemptionOnly ? 'One-Time Only' : 'Reusable'} ·{' '}
                {couponSettings.defaultValidityDays}d Platform Policy
              </span>
            </div>
            {cpn.redeemedAt && (
              <div className="flex justify-between text-emerald-700 pt-1 border-t border-slate-200">
                <span>Redeemed By</span>
                <span className="font-semibold">
                  {cpn.redeemedByStaff} ({cpn.redeemedAt})
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
