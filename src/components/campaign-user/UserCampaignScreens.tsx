import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Calendar,
  Camera,
  ChevronRight,
  Clock,
  Coins,
  Gift,
  MapPin,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { CAMPAIGN_IMAGES } from '../../data/campaignRewardsSeed';
import { SafeImage } from '../shared/TopGoBrand';

export type UserAppScreen =
  | 'home'
  | 'detail'
  | 'wallet'
  | 'earn'
  | 'hourly'
  | 'invite'
  | 'leaderboard'
  | 'rewards'
  | 'coupon'
  | 'profile';

const PHOTO_COMMENT_SAMPLES = [
  { label: 'Iced Latte', url: CAMPAIGN_IMAGES.icedLatte },
  { label: 'Khmer Dish', url: CAMPAIGN_IMAGES.khmerDish },
  { label: 'Pastry Box', url: CAMPAIGN_IMAGES.pastryBox },
  { label: 'Spa Ritual', url: CAMPAIGN_IMAGES.spaCompress },
];

export const CampaignHomeScreen: React.FC<{
  onOpenCampaign: (id: string) => void;
  onOpenBoost: (id: string) => void;
  onNavigate: (screen: UserAppScreen) => void;
}> = ({ onOpenCampaign, onOpenBoost, onNavigate }) => {
  const {
    campaigns,
    currentUser,
    cooldownSecondsLeft,
    scoreRules,
    cooldownSettings,
    getUserParticipation,
    getCampaignLeaderboard,
    joinCampaign,
  } = useCampaignRewards();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const activeCampaigns = useMemo(
    () => campaigns.filter((c) => c.status === 'active'),
    [campaigns]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(activeCampaigns.map((c) => c.category)))],
    [activeCampaigns]
  );

  const filtered = useMemo(() => {
    return activeCampaigns.filter((c) => {
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.merchantName.toLowerCase().includes(q) ||
          c.storeLocation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeCampaigns, categoryFilter, searchQuery]);

  const mins = Math.floor(cooldownSecondsLeft / 60);
  const secs = cooldownSecondsLeft % 60;
  const countdownText =
    cooldownSecondsLeft === 0
      ? 'Ready now'
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="space-y-4 pb-6">
      {/* Score Balance & Quick Entry */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-slate-300 font-medium">Available Score</p>
            <p className="font-display font-extrabold text-2xl tabular-nums mt-0.5">
              {currentUser.availableScore.toLocaleString()}{' '}
              <span className="text-sm font-semibold text-orange-400">Score</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Wallet</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('hourly')}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-left transition-colors cursor-pointer"
          >
            <span className="block text-[11px] text-orange-100 font-medium">
              Hourly Drop · +{scoreRules.hourlyClaim.amount}
            </span>
            <span className="block text-xs font-bold tabular-nums mt-0.5">
              {cooldownSettings.enabled ? countdownText : 'Paused'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('earn')}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-left transition-colors cursor-pointer"
          >
            <span className="block text-[11px] text-slate-300 font-medium">Ways to Earn</span>
            <span className="block text-xs font-bold mt-0.5">Tasks &amp; Invites</span>
          </button>
        </div>
      </div>

      {/* Search & Category Tabs */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campaigns, merchants, rewards..."
            aria-label="Search campaigns"
            className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {categories.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Campaigns Feed */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-slate-900 text-base">
            Live Campaigns
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {filtered.length} active
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
            <p className="font-semibold text-sm text-slate-900">No campaigns match</p>
            <p className="text-xs text-slate-500">
              Try another keyword or reset your category filter.
            </p>
          </div>
        ) : (
          filtered.map((camp) => {
            const participation = getUserParticipation(camp.id);
            const leaderboard = getCampaignLeaderboard(camp.id);
            const myEntry = leaderboard.find((e) => e.userId === currentUser.id);
            const totalPrizes = camp.prizeTiers.reduce(
              (sum, t) => sum + (t.isRandomReward ? t.randomWinnersCount ?? t.prizeQuantity : t.prizeQuantity),
              0
            );
            const topTier = camp.prizeTiers[0];

            return (
              <article
                key={camp.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onOpenCampaign(camp.id)}
                  className="block w-full text-left cursor-pointer"
                >
                  <div className="relative h-40 bg-slate-100">
                    <SafeImage
                      src={camp.coverImage}
                      alt={camp.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                      <p className="text-[11px] font-medium text-orange-200">
                        {camp.merchantName} · {camp.category}
                      </p>
                      <h3 className="font-display font-bold text-base leading-snug line-clamp-1">
                        {camp.title}
                      </h3>
                    </div>
                  </div>
                </button>

                <div className="p-3.5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="truncate">
                      {totalPrizes} rewards · Ends {camp.endDate}
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                      {leaderboard.length} joined
                    </span>
                  </div>

                  {topTier && (
                    <div className="bg-slate-50 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 font-medium truncate">
                        Top Prize: {topTier.prizeName}
                      </span>
                      <span className="font-semibold text-orange-600 whitespace-nowrap shrink-0">
                        Rank {topTier.rankFrom}–{topTier.rankTo}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2.5 pt-0.5">
                    {participation ? (
                      <div className="text-xs">
                        <span className="text-slate-500">Your Rank </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          #{myEntry?.rank ?? '-'}
                        </span>
                        <span className="text-slate-400"> · </span>
                        <span className="font-mono font-semibold text-orange-600 tabular-nums">
                          {participation.scoreInvested} Score
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">
                        Entry: <span className="font-semibold text-slate-900 tabular-nums">{camp.entryScoreCost} Score</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenCampaign(camp.id)}
                        className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Details
                      </button>
                      {participation ? (
                        <button
                          type="button"
                          onClick={() => onOpenBoost(camp.id)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Boost Rank</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => joinCampaign(camp.id)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Get Free
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

export const CampaignDetailScreen: React.FC<{
  campaignId: string;
  onBack: () => void;
  onOpenBoost: (campaignId: string) => void;
  onOpenLeaderboard: (campaignId: string) => void;
}> = ({ campaignId, onBack, onOpenBoost, onOpenLeaderboard }) => {
  const {
    campaigns,
    comments,
    currentUser,
    commentSettings,
    scoreRules,
    getUserParticipation,
    getCampaignLeaderboard,
    getUserCampaignCommentStats,
    joinCampaign,
    postCampaignComment,
  } = useCampaignRewards();

  const campaign = campaigns.find((c) => c.id === campaignId) ?? campaigns[0];
  const participation = getUserParticipation(campaign.id);
  const leaderboard = getCampaignLeaderboard(campaign.id);
  const myEntry = leaderboard.find((e) => e.userId === currentUser.id);
  const commentStats = getUserCampaignCommentStats(campaign.id);
  const campaignComments = comments.filter((c) => c.campaignId === campaign.id);

  const [commentType, setCommentType] = useState<'text' | 'photo'>('text');
  const [commentText, setCommentText] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(PHOTO_COMMENT_SAMPLES[0].url);
  const [commentError, setCommentError] = useState('');

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError('');
    const res = postCampaignComment({
      campaignId: campaign.id,
      commentType,
      content: commentText,
      photoUrl: commentType === 'photo' ? selectedPhoto : undefined,
    });
    if (!res.ok) {
      setCommentError(res.message);
      return;
    }
    setCommentText('');
  };

  return (
    <div className="space-y-4 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Campaigns</span>
      </button>

      {/* Hero Cover */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="relative h-44 bg-slate-100">
          <SafeImage
            src={campaign.coverImage}
            alt={campaign.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute bottom-3.5 left-4 right-4 text-white">
            <p className="text-[11px] font-medium text-orange-300">
              {campaign.merchantName} · {campaign.category}
            </p>
            <h1 className="font-display font-bold text-lg leading-snug mt-0.5">
              {campaign.title}
            </h1>
          </div>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <p className="text-slate-600 leading-relaxed">{campaign.description}</p>
          <div className="space-y-1.5 pt-1 text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{campaign.storeLocation}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="tabular-nums">
                {campaign.startDate} to {campaign.endDate}
              </span>
            </div>
          </div>

          {/* Participation Status + Primary CTA */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
            {participation ? (
              <div>
                <p className="text-[11px] text-slate-500">Current Position</p>
                <p className="font-display font-bold text-sm text-slate-900 tabular-nums">
                  Rank #{myEntry?.rank ?? '-'} · {participation.scoreInvested} Score
                </p>
              </div>
            ) : (
              <div>
                <p className="text-[11px] text-slate-500">Participation Status</p>
                <p className="font-semibold text-sm text-slate-900">
                  Not joined · {campaign.entryScoreCost} Score entry
                </p>
              </div>
            )}

            {participation ? (
              <button
                type="button"
                onClick={() => onOpenBoost(campaign.id)}
                className="min-h-[44px] px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>Boost Rank</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => joinCampaign(campaign.id)}
                className="min-h-[44px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Get Free
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dynamic Prize Tiers */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Campaign Rewards ({campaign.prizeTiers.length} Tiers)
          </h2>
          <button
            type="button"
            onClick={() => onOpenLeaderboard(campaign.id)}
            className="text-xs font-semibold text-orange-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Leaderboard</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {campaign.prizeTiers.map((tier) => (
            <div key={tier.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <SafeImage src={tier.prizeImage} alt={tier.prizeName} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{tier.prizeName}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {tier.isRandomReward
                    ? `Random Draw · ${tier.randomWinnersCount ?? tier.prizeQuantity} winners (Rank ${tier.rankFrom}+)`
                    : `Rank ${tier.rankFrom}–${tier.rankTo} · ${tier.prizeQuantity} rewards`}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-orange-600 shrink-0">
                {tier.rewardType === 'Percentage Discount' && tier.discountPercentage
                  ? `${tier.discountPercentage}% OFF`
                  : tier.rewardType}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard Preview */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-orange-500" />
            <span>Top Participants</span>
          </h2>
          <button
            type="button"
            onClick={() => onOpenLeaderboard(campaign.id)}
            className="text-xs font-semibold text-orange-600 cursor-pointer"
          >
            View All ({leaderboard.length})
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {leaderboard.slice(0, 3).map((entry) => (
            <div key={entry.userId} className="py-2 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 font-mono font-bold text-slate-500 tabular-nums">
                  #{entry.rank}
                </span>
                <span className="font-semibold text-slate-900 truncate">
                  {entry.userName}
                  {entry.userId === currentUser.id ? ' (You)' : ''}
                </span>
              </div>
              <span className="font-mono font-bold text-orange-600 tabular-nums">
                {entry.scoreInvested} Score
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Comments & Rewarded Comments Counter */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-orange-500" />
            <span>Community Comments ({campaignComments.length})</span>
          </h2>
          <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
            {commentSettings.commentRewardsEnabled
              ? `${commentStats.remainingRewarded} rewarded left`
              : 'Comment rewards off'}
          </span>
        </div>

        {!commentSettings.commentsEnabled ? (
          <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-500">
            Comments are currently disabled by Platform CMS settings.
          </div>
        ) : (
          <form onSubmit={handlePostComment} className="space-y-2.5">
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              {commentSettings.allowTextComments && (
                <button
                  type="button"
                  onClick={() => setCommentType('text')}
                  className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                    commentType === 'text'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Text ({scoreRules.textComment.enabled ? `+${scoreRules.textComment.amount}` : '0'} Score)
                </button>
              )}
              {commentSettings.allowPhotoComments && (
                <button
                  type="button"
                  onClick={() => setCommentType('photo')}
                  className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                    commentType === 'photo'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>
                    Photo ({scoreRules.photoComment.enabled ? `+${scoreRules.photoComment.amount}` : '0'} Score)
                  </span>
                </button>
              )}
            </div>

            {commentType === 'photo' && commentSettings.allowPhotoComments && (
              <div className="grid grid-cols-4 gap-1.5">
                {PHOTO_COMMENT_SAMPLES.map((sample) => (
                  <button
                    key={sample.url}
                    type="button"
                    onClick={() => setSelectedPhoto(sample.url)}
                    className={`rounded-lg overflow-hidden border-2 aspect-square cursor-pointer ${
                      selectedPhoto === sample.url
                        ? 'border-orange-500'
                        : 'border-transparent'
                    }`}
                  >
                    <SafeImage src={sample.url} alt={sample.label} />
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share your visit or campaign tip..."
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                type="submit"
                disabled={commentStats.remainingComments <= 0}
                className="min-h-[40px] px-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
              <span>
                Comments left for this campaign: {commentStats.remainingComments} /{' '}
                {commentSettings.maxCommentsPerUserPerCampaign}
              </span>
              {commentError && <span className="text-rose-600 font-semibold">{commentError}</span>}
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {campaignComments.map((cmt) => (
            <div key={cmt.id} className="py-2.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">{cmt.userName}</span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {cmt.createdAt}
                  {cmt.scoreAwarded > 0 ? ` · +${cmt.scoreAwarded} Score` : ''}
                </span>
              </div>
              <p className="text-slate-600">{cmt.content}</p>
              {cmt.photoUrl && (
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100">
                  <SafeImage src={cmt.photoUrl} alt="Comment photo" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const BoostRankDialog: React.FC<{
  campaignId: string | null;
  onClose: () => void;
}> = ({ campaignId, onClose }) => {
  const {
    campaigns,
    currentUser,
    getUserParticipation,
    getCampaignLeaderboard,
    boostCampaignRank,
  } = useCampaignRewards();

  const [amountInput, setAmountInput] = useState('50');
  const [error, setError] = useState('');

  if (!campaignId) return null;
  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) return null;

  const participation = getUserParticipation(campaign.id);
  const currentScore = participation?.scoreInvested ?? 0;
  const leaderboard = getCampaignLeaderboard(campaign.id);
  const currentRank = leaderboard.find((e) => e.userId === currentUser.id)?.rank;

  const parsedAmount = Math.max(0, Math.floor(Number(amountInput) || 0));
  const projectedScore = currentScore + parsedAmount;
  const projectedRank =
    leaderboard.filter(
      (e) => e.userId !== currentUser.id && e.scoreInvested > projectedScore
    ).length + 1;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = boostCampaignRank(campaign.id, parsedAmount);
    if (!res.ok) {
      setError(res.message);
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
      <div className="bg-white w-full max-w-[390px] rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl border border-slate-200">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-orange-600 uppercase tracking-wide">
              Boost Rank
            </p>
            <h3 className="font-display font-bold text-slate-900 text-base">
              {campaign.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Boost Rank dialog"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-3 text-center">
          <div>
            <p className="text-[11px] text-slate-500">Current Rank</p>
            <p className="font-mono font-bold text-sm text-slate-900 tabular-nums mt-0.5">
              {currentRank ? `#${currentRank}` : 'New'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Invested</p>
            <p className="font-mono font-bold text-sm text-slate-900 tabular-nums mt-0.5">
              {currentScore}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Projected</p>
            <p className="font-mono font-bold text-sm text-orange-600 tabular-nums mt-0.5">
              #{projectedRank}
            </p>
          </div>
        </div>

        <form onSubmit={handleConfirm} className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="boost-score-input" className="font-semibold text-slate-700">
              Score to Allocate
            </label>
            <span className="text-slate-500 tabular-nums">
              Wallet: {currentUser.availableScore} Score
            </span>
          </div>

          <input
            id="boost-score-input"
            type="number"
            min={1}
            max={currentUser.availableScore}
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 font-mono font-bold text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />

          <div className="grid grid-cols-4 gap-2">
            {[20, 50, 100, 200].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmountInput(String(preset))}
                className="min-h-[38px] rounded-xl bg-slate-100 hover:bg-orange-50 hover:text-orange-700 text-xs font-mono font-semibold text-slate-700 cursor-pointer"
              >
                +{preset}
              </button>
            ))}
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Boost (+{parsedAmount})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
