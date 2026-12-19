import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Gift,
  MessageSquare,
  QrCode,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';
import { UserAppScreen } from './UserCampaignScreens';

export const ScoreWalletScreen: React.FC<{
  onNavigate: (screen: UserAppScreen) => void;
}> = ({ onNavigate }) => {
  const { currentUser, scoreTransactions } = useCampaignRewards();
  const [filter, setFilter] = useState<'all' | 'earned' | 'spent'>('all');

  const userTxns = useMemo(() => {
    return scoreTransactions
      .filter((t) => t.userId === currentUser.id)
      .filter((t) => {
        if (filter === 'earned') return t.amount > 0;
        if (filter === 'spent') return t.amount < 0;
        return true;
      });
  }, [scoreTransactions, currentUser.id, filter]);

  return (
    <div className="space-y-4 pb-6">
      <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-300">Available Score Balance</p>
            <p className="font-display font-extrabold text-3xl tabular-nums mt-1">
              {currentUser.availableScore.toLocaleString()}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
          <div>
            <p className="text-slate-400">Total Earned</p>
            <p className="font-mono font-bold text-emerald-400 tabular-nums mt-0.5">
              +{currentUser.lifetimeScoreEarned.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Total Invested</p>
            <p className="font-mono font-bold text-orange-400 tabular-nums mt-0.5">
              -{currentUser.lifetimeScoreUsed.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('hourly')}
          className="min-h-[44px] px-3 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Clock className="w-4 h-4" />
          <span>Hourly Claim</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('earn')}
          className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Coins className="w-4 h-4 text-orange-500" />
          <span>Ways to Earn</span>
        </button>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-slate-900 text-sm">Score History</h2>
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px]">
            {(['all', 'earned', 'spent'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-md font-semibold capitalize cursor-pointer ${
                  filter === tab ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {userTxns.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No Score activity recorded for this filter.
            </p>
          ) : (
            userTxns.map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{tx.description}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {tx.type} · {tx.createdAt}
                  </p>
                </div>
                <span
                  className={`font-mono font-bold tabular-nums shrink-0 ${
                    tx.amount >= 0 ? 'text-emerald-600' : 'text-slate-900'
                  }`}
                >
                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

export const WaysToEarnScreen: React.FC<{
  onNavigate: (screen: UserAppScreen) => void;
}> = ({ onNavigate }) => {
  const { scoreRules, commentSettings, cooldownSettings, currentUser } = useCampaignRewards();

  const tasks = [
    {
      id: 'reg',
      title: 'Registration Bonus',
      desc: 'Credited automatically upon TopGo account setup.',
      amount: scoreRules.registration.amount,
      enabled: scoreRules.registration.enabled,
      actionLabel: 'Credited',
      onClick: () => onNavigate('wallet'),
    },
    {
      id: 'hourly',
      title: 'Hourly Score Claim',
      desc: `Claim every ${cooldownSettings.defaultCooldownMinutes} mins on the Hourly Claim screen.`,
      amount: scoreRules.hourlyClaim.amount,
      enabled: scoreRules.hourlyClaim.enabled && cooldownSettings.enabled,
      actionLabel: 'Claim Now',
      onClick: () => onNavigate('hourly'),
    },
    {
      id: 'invite',
      title: 'Invite a Friend',
      desc: 'Share your referral code and earn when friends register.',
      amount: scoreRules.invitation.amount,
      enabled: scoreRules.invitation.enabled,
      actionLabel: 'Invite',
      onClick: () => onNavigate('invite'),
    },
    {
      id: 'text_comment',
      title: 'Text Comment on Campaign',
      desc: `Up to ${commentSettings.maxRewardedCommentsPerUserPerCampaign} rewarded comments per campaign.`,
      amount: scoreRules.textComment.amount,
      enabled:
        scoreRules.textComment.enabled &&
        commentSettings.commentsEnabled &&
        commentSettings.commentRewardsEnabled &&
        commentSettings.allowTextComments,
      actionLabel: 'Comment',
      onClick: () => onNavigate('home'),
    },
    {
      id: 'photo_comment',
      title: 'Photo Comment on Campaign',
      desc: 'Attach a real visit photo on any active campaign.',
      amount: scoreRules.photoComment.amount,
      enabled:
        scoreRules.photoComment.enabled &&
        commentSettings.commentsEnabled &&
        commentSettings.commentRewardsEnabled &&
        commentSettings.allowPhotoComments,
      actionLabel: 'Add Photo',
      onClick: () => onNavigate('home'),
    },
  ];

  return (
    <div className="space-y-4 pb-6">
      <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-orange-800">Current Wallet Balance</p>
          <p className="font-display font-extrabold text-2xl text-slate-900 tabular-nums mt-0.5">
            {currentUser.availableScore} Score
          </p>
        </div>
        <Coins className="w-8 h-8 text-orange-500 shrink-0" />
      </div>

      <div className="space-y-2.5">
        <h2 className="font-display font-bold text-slate-900 text-sm">
          Active Earning Rules (Synced from Platform CMS)
        </h2>

        {tasks.map((task) => (
          <div
            key={task.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-slate-900 truncate">{task.title}</p>
                {!task.enabled && (
                  <span className="text-[10px] font-semibold text-slate-400">Disabled</span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">{task.desc}</p>
              <p className="font-mono font-bold text-xs text-orange-600 tabular-nums mt-1">
                +{task.amount} Score
              </p>
            </div>
            <button
              type="button"
              disabled={!task.enabled}
              onClick={task.onClick}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
            >
              {task.actionLabel}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const HourlyScoreClaimScreen: React.FC = () => {
  const {
    cooldownSettings,
    scoreRules,
    cooldownSecondsLeft,
    fastForwardCooldown,
    claimHourlyScore,
    currentUser,
  } = useCampaignRewards();

  const [selectedOverrideCampaignId, setSelectedOverrideCampaignId] = useState<string>('');

  const activeOverride = cooldownSettings.campaignOverrides.find(
    (o) => o.campaignId === selectedOverrideCampaignId && o.enabled
  );

  const rewardAmount = activeOverride
    ? activeOverride.scorePerClaim
    : scoreRules.hourlyClaim.amount;
  const durationMins = activeOverride
    ? activeOverride.cooldownMinutes
    : cooldownSettings.defaultCooldownMinutes;

  const isEnabled = cooldownSettings.enabled && scoreRules.hourlyClaim.enabled;
  const isReady = isEnabled && cooldownSecondsLeft === 0;

  const mins = Math.floor(cooldownSecondsLeft / 60);
  const secs = cooldownSecondsLeft % 60;

  return (
    <div className="space-y-4 pb-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto">
          <Clock className="w-7 h-7" />
        </div>
        <div>
          <p className="text-xs font-semibold text-orange-600">Hourly Score Claim</p>
          <h1 className="font-display font-extrabold text-2xl text-slate-900 mt-1 tabular-nums">
            +{rewardAmount} Score
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Cooldown interval: {durationMins} min · Balance: {currentUser.availableScore} Score
          </p>
        </div>

        <div className="bg-slate-50 rounded-2xl py-4 px-5 border border-slate-100">
          <p className="text-[11px] font-medium text-slate-500">
            {!isEnabled
              ? 'Hourly Score Claim Disabled in Platform CMS'
              : isReady
              ? 'Cooldown Complete — Ready to Claim'
              : 'Next Drop Countdown'}
          </p>
          <p className="font-mono font-extrabold text-3xl text-slate-900 tabular-nums mt-1">
            {!isEnabled
              ? '--:--'
              : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`}
          </p>
        </div>

        {cooldownSettings.campaignOverrides.some((o) => o.enabled) && (
          <div className="text-left space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Campaign Cooldown Override
            </label>
            <select
              value={selectedOverrideCampaignId}
              onChange={(e) => setSelectedOverrideCampaignId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="">
                Global Default ({cooldownSettings.defaultCooldownMinutes}m · +
                {scoreRules.hourlyClaim.amount} Score)
              </option>
              {cooldownSettings.campaignOverrides
                .filter((o) => o.enabled)
                .map((ov) => (
                  <option key={ov.campaignId} value={ov.campaignId}>
                    {ov.campaignTitle} ({ov.cooldownMinutes}m · +{ov.scorePerClaim} Score)
                  </option>
                ))}
            </select>
          </div>
        )}

        <div className="space-y-2">
          <button
            type="button"
            disabled={!isReady}
            onClick={() => claimHourlyScore(selectedOverrideCampaignId || undefined)}
            className="w-full min-h-[48px] rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-bold cursor-pointer"
          >
            {isReady ? `Claim +${rewardAmount} Score` : 'Waiting for Cooldown'}
          </button>

          {isEnabled && cooldownSecondsLeft > 0 && (
            <button
              type="button"
              onClick={fastForwardCooldown}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Skip Cooldown (Prototype Demo)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const InviteFriendScreen: React.FC = () => {
  const { currentUser, scoreRules, referralInvites, sendReferralInvite, showToast } =
    useCampaignRewards();
  const [friendName, setFriendName] = useState('');
  const [friendContact, setFriendContact] = useState('');
  const [simulateInstantJoin, setSimulateInstantJoin] = useState(true);
  const [copied, setCopied] = useState(false);

  const myInvites = referralInvites.filter((r) => r.referrerUserId === currentUser.id);
  const totalEarnedFromInvites = myInvites.reduce((s, r) => s + r.scoreAwarded, 0);

  const handleCopy = () => {
    setCopied(true);
    showToast(`Copied referral code ${currentUser.referralCode}!`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = sendReferralInvite(friendName, friendContact, simulateInstantJoin);
    if (res.ok) {
      setFriendName('');
      setFriendContact('');
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-orange-300 font-semibold">Referral Program</p>
            <h1 className="font-display font-bold text-lg mt-0.5">
              Earn +{scoreRules.invitation.enabled ? scoreRules.invitation.amount : 0} Score per Friend
            </h1>
          </div>
          <UserPlus className="w-6 h-6 text-orange-400 shrink-0" />
        </div>
        <p className="text-xs text-slate-300">
          {scoreRules.invitation.enabled
            ? 'Share your TopGo referral code. Score is awarded as soon as your friend registers.'
            : 'Invitation rewards are currently paused in Platform CMS.'}
        </p>

        <div className="bg-white/10 rounded-xl p-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] text-slate-300">Your Referral Code</p>
            <p className="font-mono font-bold text-base tracking-wider">
              {currentUser.referralCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] px-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-slate-400 block">Friends Joined</span>
            <span className="font-mono font-bold text-sm tabular-nums">
              {currentUser.invitedCount}
            </span>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-slate-400 block">Referral Score</span>
            <span className="font-mono font-bold text-sm text-emerald-400 tabular-nums">
              +{totalEarnedFromInvites}
            </span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
      >
        <h2 className="font-display font-bold text-slate-900 text-sm">Send Mock Invite</h2>
        <input
          type="text"
          value={friendName}
          onChange={(e) => setFriendName(e.target.value)}
          placeholder="Friend's full name"
          className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
        />
        <input
          type="text"
          value={friendContact}
          onChange={(e) => setFriendContact(e.target.value)}
          placeholder="Phone or email"
          className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
        />
        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={simulateInstantJoin}
            onChange={(e) => setSimulateInstantJoin(e.target.checked)}
            className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
          />
          <span>Simulate friend registers immediately (+{scoreRules.invitation.amount} Score)</span>
        </label>
        <button
          type="submit"
          className="w-full min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
        >
          Send Invitation
        </button>
      </form>

      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
        <h2 className="font-display font-bold text-slate-900 text-sm">Invited Friends</h2>
        <div className="divide-y divide-slate-100">
          {myInvites.map((inv) => (
            <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-slate-900">{inv.friendName}</p>
                <p className="text-[11px] text-slate-500">
                  {inv.friendContact} · {inv.invitedAt}
                </p>
              </div>
              <div className="text-right">
                <StatusLabel status={inv.status === 'Pending' ? 'pending' : 'confirmed'} />
                {inv.scoreAwarded > 0 && (
                  <p className="font-mono font-bold text-[11px] text-emerald-600 mt-0.5 tabular-nums">
                    +{inv.scoreAwarded}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const LeaderboardScreen: React.FC<{
  selectedCampaignId: string;
  onSelectCampaign: (id: string) => void;
  onOpenBoost: (id: string) => void;
}> = ({ selectedCampaignId, onSelectCampaign, onOpenBoost }) => {
  const {
    campaigns,
    currentUser,
    getCampaignLeaderboard,
    getUserParticipation,
    joinCampaign,
  } = useCampaignRewards();

  const activeList = campaigns.filter((c) => c.status === 'active' || c.status === 'ended');
  const activeCamp = activeList.find((c) => c.id === selectedCampaignId) ?? activeList[0];
  const entries = activeCamp ? getCampaignLeaderboard(activeCamp.id) : [];
  const participation = activeCamp ? getUserParticipation(activeCamp.id) : undefined;
  const myEntry = entries.find((e) => e.userId === currentUser.id);

  if (!activeCamp) return null;

  return (
    <div className="space-y-4 pb-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <label className="text-xs font-semibold text-slate-700 block">
          Campaign Leaderboard
        </label>
        <select
          value={activeCamp.id}
          onChange={(e) => onSelectCampaign(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
        >
          {activeList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.merchantName})
            </option>
          ))}
        </select>

        <div className="bg-orange-50 rounded-xl p-3 flex items-center justify-between gap-2">
          <div className="text-xs">
            <p className="text-slate-600">Your Current Rank</p>
            <p className="font-display font-bold text-base text-slate-900 tabular-nums">
              {myEntry
                ? `#${myEntry.rank} · ${myEntry.scoreInvested} Score`
                : 'Not ranked yet'}
            </p>
          </div>
          {participation ? (
            <button
              type="button"
              onClick={() => onOpenBoost(activeCamp.id)}
              className="min-h-[40px] px-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Boost Rank</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => joinCampaign(activeCamp.id)}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Get Free
            </button>
          )}
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-900 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-orange-500" />
            Rankings ({entries.length})
          </span>
          <span className="text-slate-500">Matched to Prize Tiers</span>
        </div>

        <div className="divide-y divide-slate-100">
          {entries.map((entry) => {
            const isMe = entry.userId === currentUser.id;
            return (
              <div
                key={entry.userId}
                className={`px-4 py-3 flex items-center justify-between gap-2 text-xs ${
                  isMe ? 'bg-orange-50/70' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg font-mono font-bold flex items-center justify-center tabular-nums shrink-0 ${
                      entry.rank <= 3
                        ? 'bg-orange-500 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {entry.rank}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {entry.userName} {isMe ? '(You)' : ''}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {entry.matchingTier
                        ? entry.matchingTier.prizeName
                        : 'Participant'}
                    </p>
                  </div>
                </div>
                <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  {entry.scoreInvested}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export const RewardsCenterScreen: React.FC<{
  onOpenCoupon: (couponId: string) => void;
}> = ({ onOpenCoupon }) => {
  const { coupons, currentUser } = useCampaignRewards();
  const [tab, setTab] = useState<'available' | 'past'>('available');

  const userCoupons = coupons.filter((c) => c.userId === currentUser.id);
  const displayed = userCoupons.filter((c) =>
    tab === 'available' ? c.status === 'available' : c.status !== 'available'
  );

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-1 bg-slate-200/80 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('available')}
          className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'available' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
          }`}
        >
          Available ({userCoupons.filter((c) => c.status === 'available').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('past')}
          className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'past' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
          }`}
        >
          Used &amp; Expired ({userCoupons.filter((c) => c.status !== 'available').length})
        </button>
      </div>

      {displayed.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
          <Gift className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">No rewards in this tab</p>
          <p className="text-xs text-slate-500">
            Climb campaign leaderboards or win lucky draws to unlock rewards here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((cpn) => (
            <button
              key={cpn.id}
              type="button"
              onClick={() => onOpenCoupon(cpn.id)}
              className="w-full text-left bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center gap-3 hover:border-orange-300 transition-colors cursor-pointer"
            >
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <SafeImage src={cpn.prizeImage} alt={cpn.prizeName} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-orange-600 truncate">
                    {cpn.merchantName}
                  </span>
                  <StatusLabel
                    status={cpn.status === 'available' ? 'active' : cpn.status}
                  />
                </div>
                <p className="font-bold text-xs text-slate-900 truncate mt-0.5">
                  {cpn.prizeName}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  Code: <span className="font-mono font-semibold">{cpn.code}</span> · Exp{' '}
                  {cpn.expiresAt}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const CouponDetailScreen: React.FC<{
  couponId: string;
  onBack: () => void;
}> = ({ couponId, onBack }) => {
  const { coupons, couponSettings, redeemCouponCode } = useCampaignRewards();
  const coupon = coupons.find((c) => c.id === couponId) ?? coupons[0];

  if (!coupon) return null;

  return (
    <div className="space-y-4 pb-6">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Rewards Center</span>
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="h-36 bg-slate-100 relative">
          <SafeImage src={coupon.prizeImage} alt={coupon.prizeName} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <p className="text-[11px] text-orange-200 font-medium">{coupon.merchantName}</p>
            <h1 className="font-display font-bold text-base leading-snug">
              {coupon.prizeName}
            </h1>
          </div>
        </div>

        <div className="p-5 space-y-4 text-center">
          <div className="flex items-center justify-center">
            <StatusLabel
              status={coupon.status === 'available' ? 'active' : coupon.status}
              size="md"
            />
          </div>

          {/* Crisp SVG QR Code Placeholder */}
          <div className="w-44 h-44 mx-auto bg-white border border-slate-200 rounded-2xl p-3 flex flex-col items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="w-32 h-32 text-slate-900"
              aria-label={`QR code for ${coupon.code}`}
            >
              <rect x="6" y="6" width="34" height="34" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="16" y="16" width="14" height="14" rx="2" fill="currentColor" />
              <rect x="80" y="6" width="34" height="34" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="90" y="16" width="14" height="14" rx="2" fill="currentColor" />
              <rect x="6" y="80" width="34" height="34" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="16" y="90" width="14" height="14" rx="2" fill="currentColor" />
              <rect x="48" y="10" width="8" height="8" fill="currentColor" />
              <rect x="64" y="10" width="8" height="8" fill="currentColor" />
              <rect x="48" y="26" width="24" height="8" fill="currentColor" />
              <rect x="10" y="50" width="16" height="8" fill="currentColor" />
              <rect x="34" y="50" width="16" height="8" fill="currentColor" />
              <rect x="58" y="48" width="16" height="16" fill="currentColor" />
              <rect x="82" y="50" width="28" height="8" fill="currentColor" />
              <rect x="48" y="72" width="16" height="16" fill="currentColor" />
              <rect x="72" y="74" width="12" height="12" fill="currentColor" />
              <rect x="92" y="72" width="18" height="18" fill="currentColor" />
              <rect x="50" y="96" width="26" height="14" fill="currentColor" />
              <rect x="84" y="98" width="26" height="12" fill="currentColor" />
            </svg>
          </div>

          <div>
            <p className="text-[11px] text-slate-500">Voucher Code</p>
            <p className="font-mono font-extrabold text-xl text-slate-900 tracking-wider mt-0.5">
              {coupon.code}
            </p>
          </div>

          <div className="bg-slate-50 rounded-xl p-3.5 text-left text-xs space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Campaign</span>
              <span className="font-semibold text-slate-900 text-right truncate">
                {coupon.campaignTitle}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Store Location</span>
              <span className="font-medium text-slate-800 text-right">
                {coupon.storeLocation}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Expiry Date</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {coupon.expiresAt}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Redemption Rule</span>
              <span className="font-medium text-slate-800">
                {couponSettings.oneTimeRedemptionOnly ? 'One-Time Use' : 'Reusable'}
              </span>
            </div>
            {coupon.redeemedAt && (
              <div className="flex justify-between gap-2 pt-1 border-t border-slate-200">
                <span className="text-slate-500">Redeemed At</span>
                <span className="font-mono text-slate-800 tabular-nums">
                  {coupon.redeemedAt} ({coupon.redeemedByStaff})
                </span>
              </div>
            )}
          </div>

          {coupon.status === 'available' && (
            <button
              type="button"
              onClick={() => redeemCouponCode(coupon.code, 'Counter Verification Demo')}
              className="w-full min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>Simulate In-Store Scan Redemption</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const UserProfileScreen: React.FC<{
  onNavigate: (screen: UserAppScreen) => void;
}> = ({ onNavigate }) => {
  const { users, currentUser, setCurrentUserId, participations, coupons } =
    useCampaignRewards();

  const joinedCount = participations.filter((p) => p.userId === currentUser.id).length;
  const availableCoupons = coupons.filter(
    (c) => c.userId === currentUser.id && c.status === 'available'
  ).length;

  return (
    <div className="space-y-4 pb-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-orange-500 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
          {currentUser.avatarInitials}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display font-bold text-base text-slate-900 truncate">
            {currentUser.name}
          </h1>
          <p className="text-xs text-slate-500 truncate">
            {currentUser.city} · {currentUser.phone}
          </p>
          <p className="text-[11px] font-mono text-orange-600 font-semibold mt-0.5">
            Referral: {currentUser.referralCode}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-3">
          <p className="font-mono font-bold text-lg text-orange-600 tabular-nums">
            {currentUser.availableScore}
          </p>
          <p className="text-[11px] text-slate-500">Score</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3">
          <p className="font-mono font-bold text-lg text-slate-900 tabular-nums">
            {joinedCount}
          </p>
          <p className="text-[11px] text-slate-500">Campaigns</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3">
          <p className="font-mono font-bold text-lg text-emerald-600 tabular-nums">
            {availableCoupons}
          </p>
          <p className="text-[11px] text-slate-500">Coupons</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {[
          { label: 'Score Wallet & History', screen: 'wallet' as const, icon: Wallet },
          { label: 'Ways to Earn Score', screen: 'earn' as const, icon: Coins },
          { label: 'Hourly Score Claim', screen: 'hourly' as const, icon: Clock },
          { label: 'Invite a Friend', screen: 'invite' as const, icon: Users },
          { label: 'Rewards Center & Coupons', screen: 'rewards' as const, icon: Award },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => onNavigate(item.screen)}
              className="w-full min-h-[48px] px-4 flex items-center justify-between text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 text-orange-500" />
                <span>{item.label}</span>
              </span>
              <span className="text-slate-400">Open</span>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
        <label className="text-xs font-semibold text-slate-700 block">
          Switch Mock User (Prototype Preview)
        </label>
        <select
          value={currentUser.id}
          onChange={(e) => setCurrentUserId(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white font-medium"
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.availableScore} Score · {u.city})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
