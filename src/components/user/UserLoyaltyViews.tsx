import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Crown,
  Flame,
  Gift,
  MapPin,
  Sparkles,
  Store,
  Ticket,
  TrendingUp,
} from 'lucide-react';
import {
  LoyaltyReward,
  LoyaltyVoucherStatus,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { LoyaltyQrCode } from '../shared/LoyaltyQrCode';
import { SafeImage } from '../shared/TopGoBrand';

const MobileBackHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}> = ({ title, subtitle, onBack, rightSlot }) => (
  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
    <div className="flex items-center gap-2.5 min-w-0">
      <button
        type="button"
        onClick={onBack}
        className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer"
        aria-label="Back"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <div className="min-w-0">
        <h1 className="font-display font-bold text-base text-slate-900 truncate">{title}</h1>
        {subtitle && <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>}
      </div>
    </div>
    {rightSlot}
  </div>
);

// ============================================================================
// 6.2 Daily Check-in Page
// ============================================================================

export const UserDailyCheckinView: React.FC<{
  onBack: () => void;
  onOpenEarnPoints: () => void;
  onOpenRewards: () => void;
}> = ({ onBack, onOpenEarnPoints, onOpenRewards }) => {
  const {
    pointsSettings,
    earningMethods,
    activeLoyaltyUser,
    getUserMembershipStatus,
    performUserCheckin,
  } = useLoyaltyPrototype();

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const dailyRule = earningMethods.find((m) => m.methodKey === 'daily_checkin');
  const streakRule = earningMethods.find((m) => m.methodKey === 'consecutive_checkin');
  const requiredDays = streakRule?.consecutiveDaysRequired ?? 7;
  const dailyPts = dailyRule?.pointsAmount ?? 5;
  const bonusPts = streakRule?.pointsAmount ?? 10;

  const membership = getUserMembershipStatus(activeLoyaltyUser.availablePoints);
  const systemReady = pointsSettings.enabled && Boolean(dailyRule?.enabled);
  const canCheckin = systemReady && !activeLoyaltyUser.checkedInToday;

  const handleCheckin = () => {
    const res = performUserCheckin(activeLoyaltyUser.userId);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: res.error ?? 'Could not complete daily check-in.',
      });
      return;
    }
    const base = res.awardedPoints ?? 0;
    const bonus = res.bonusAwarded ?? 0;
    const total = base + bonus;
    setFeedback({
      type: 'success',
      message:
        bonus > 0
          ? `Day ${res.newStreak} check-in complete! Earned +${base} daily pts and +${bonus} consecutive streak bonus (+${total} pts total).`
          : `Day ${res.newStreak} check-in complete! Earned +${base} ${pointsSettings.pointsName}.`,
    });
  };

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Daily Check-in"
        subtitle={pointsSettings.pointsName}
        onBack={onBack}
      />

      {/* Green Loyalty Hero Status Card */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 via-green-700 to-emerald-800 text-white p-5 space-y-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
              Current Status
            </p>
            <h2 className="font-display font-extrabold text-xl mt-0.5">
              {!systemReady
                ? 'Check-in Paused'
                : activeLoyaltyUser.checkedInToday
                ? 'Checked In Today'
                : 'Ready to Check In'}
            </h2>
            <p className="text-xs text-emerald-100 mt-1">
              Available Balance:{' '}
              <span className="font-bold text-white tabular-nums">
                {activeLoyaltyUser.availablePoints.toLocaleString()} pts
              </span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-6 h-6 text-white" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/15 tabular-nums">
          <div>
            <p className="text-[10px] text-emerald-100 uppercase">Streak</p>
            <p className="font-display font-extrabold text-base flex items-center gap-1">
              <Flame className="w-4 h-4 text-amber-300" />
              <span>{activeLoyaltyUser.consecutiveDays} Days</span>
            </p>
          </div>
          <div>
            <p className="text-[10px] text-emerald-100 uppercase">Daily Reward</p>
            <p className="font-display font-extrabold text-base">+{dailyPts} pts</p>
          </div>
          <div>
            <p className="text-[10px] text-emerald-100 uppercase">
              Day {requiredDays} Bonus
            </p>
            <p className="font-display font-extrabold text-base">
              {streakRule?.enabled ? `+${bonusPts} pts` : 'Paused'}
            </p>
          </div>
        </div>
      </div>

      {/* Weekly Check-in Calendar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-sm text-slate-900">
              Weekly Check-in Calendar
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Complete {requiredDays} consecutive days to earn +{bonusPts} bonus pts
            </p>
          </div>
          <span className="text-xs font-bold text-green-700 tabular-nums">
            {activeLoyaltyUser.weeklyCheckins.filter((d) => d.completed).length}/7 days
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {activeLoyaltyUser.weeklyCheckins.map((day, idx) => {
            const isSeventh = idx === 6;
            const isTodayTarget = Boolean(day.isToday) && !day.completed;
            return (
              <div
                key={day.dayLabel}
                className={`rounded-xl py-2.5 px-1 flex flex-col items-center justify-between gap-1.5 border text-center transition-colors ${
                  day.completed
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : isTodayTarget
                    ? 'bg-green-50/70 border-green-600 ring-2 ring-green-600/20 text-slate-900'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">{day.dayLabel}</span>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums ${
                    day.completed
                      ? 'bg-green-600 text-white'
                      : isTodayTarget
                      ? 'bg-white border border-green-600 text-green-700'
                      : 'bg-white border border-slate-200 text-slate-400'
                  }`}
                >
                  {day.completed ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : isSeventh && streakRule?.enabled ? (
                    `+${dailyPts + bonusPts}`
                  ) : (
                    `+${dailyPts}`
                  )}
                </div>
                <span className="text-[9px] font-semibold">
                  {day.completed ? 'Done' : day.isToday ? 'Today' : isSeventh ? 'Bonus' : 'Day ' + (idx + 1)}
                </span>
              </div>
            );
          })}
        </div>

        {!systemReady && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Daily Check-in is currently paused by Platform CMS settings.
          </div>
        )}

        <button
          type="button"
          disabled={!canCheckin}
          onClick={handleCheckin}
          className="w-full min-h-[46px] py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {activeLoyaltyUser.checkedInToday ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Checked In Today</span>
            </>
          ) : !systemReady ? (
            <span>Check-in Unavailable</span>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                Check In Now (+{dailyPts} pts)
              </span>
            </>
          )}
        </button>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs leading-relaxed ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.message}
          </div>
        )}
      </div>

      {/* Membership Progress Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-500" />
            <p className="font-display font-bold text-sm text-slate-900">
              {membership.currentLevel.name} Member
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            {membership.nextLevel
              ? `${membership.pointsToNext} pts to ${membership.nextLevel.name}`
              : 'Highest tier unlocked'}
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-green-600 transition-all"
            style={{ width: `${membership.progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={onOpenEarnPoints}
            className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
          >
            See All Ways to Earn →
          </button>
          <button
            type="button"
            onClick={onOpenRewards}
            className="text-xs font-semibold text-slate-700 hover:text-green-700 cursor-pointer"
          >
            Browse Rewards →
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6.3 Earn Points Page
// ============================================================================

export const UserEarnPointsView: React.FC<{
  onBack: () => void;
  onOpenCheckin: () => void;
  onOpenInvite: () => void;
  onOpenExploreShops?: () => void;
}> = ({ onBack, onOpenCheckin, onOpenInvite, onOpenExploreShops }) => {
  const { pointsSettings, earningMethods, activeLoyaltyUser } = useLoyaltyPrototype();

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Earn Points"
        subtitle={`Balance: ${activeLoyaltyUser.availablePoints.toLocaleString()} pts`}
        onBack={onBack}
      />

      <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-green-600 text-white p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-emerald-100 uppercase font-semibold">
            {pointsSettings.pointsName} Rules
          </p>
          <p className="font-display font-bold text-sm mt-0.5">
            Complete everyday actions to unlock partner rewards
          </p>
          <p className="text-[11px] text-emerald-100 mt-1 tabular-nums">
            Earned today: {activeLoyaltyUser.earnedToday} / {pointsSettings.dailyEarningLimit} pts daily cap
          </p>
        </div>
        <TrendingUp className="w-7 h-7 text-emerald-100 shrink-0" />
      </div>

      {!pointsSettings.enabled && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Points earning is temporarily paused by Platform Administration.
        </div>
      )}

      <div className="space-y-2.5">
        {earningMethods.map((method) => {
          const actionLabel =
            method.methodKey === 'daily_checkin' || method.methodKey === 'consecutive_checkin'
              ? 'Open Check-in'
              : method.methodKey === 'referral'
              ? 'Invite Friends'
              : onOpenExploreShops
              ? 'Explore Shops'
              : null;

          const handleAction = () => {
            if (method.methodKey === 'daily_checkin' || method.methodKey === 'consecutive_checkin') {
              onOpenCheckin();
            } else if (method.methodKey === 'referral') {
              onOpenInvite();
            } else {
              onOpenExploreShops?.();
            }
          };

          return (
            <div
              key={method.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      {method.label}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold ${
                        method.enabled ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      · {method.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {method.triggerConditions}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-display font-extrabold text-xs tabular-nums">
                    +{method.pointsDisplayLabel}
                  </span>
                </div>
              </div>

              {method.methodKey === 'referral' && (
                <p className="text-[11px] text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                  Referrer: +{method.referrerReward ?? method.pointsAmount} pts · New Friend: +
                  {method.newUserReward ?? 30} pts · First Activity Bonus: +
                  {method.qualifyingActivityBonus ?? 25} pts
                </p>
              )}

              {method.methodKey === 'campaign' && method.campaignName && (
                <p className="text-[11px] text-emerald-800 bg-emerald-50/60 rounded-xl px-3 py-2">
                  Campaign: <strong>{method.campaignName}</strong> ({method.startDate} to {method.endDate})
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span className="tabular-nums">
                  Limit: {method.dailyLimit}/day · {method.monthlyLimit}/mo
                </span>
                {actionLabel && method.enabled && (
                  <button
                    type="button"
                    onClick={handleAction}
                    className="font-bold text-green-700 hover:underline cursor-pointer"
                  >
                    {actionLabel} →
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 6.4 Points History Page
// ============================================================================

export const UserPointsHistoryView: React.FC<{
  onBack: () => void;
  onOpenRewards: () => void;
}> = ({ onBack, onOpenRewards }) => {
  const { pointsSettings, transactions, activeLoyaltyUser } = useLoyaltyPrototype();
  const [filter, setFilter] = useState<'all' | 'Earned' | 'Redeemed'>('all');

  const userTxs = useMemo(
    () =>
      transactions.filter(
        (tx) =>
          tx.userId === activeLoyaltyUser.userId &&
          (filter === 'all' || tx.direction === filter)
      ),
    [transactions, activeLoyaltyUser.userId, filter]
  );

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Points History"
        subtitle={activeLoyaltyUser.name}
        onBack={onBack}
      />

      {/* Green Balance Header */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-emerald-100 font-semibold">
              Available {pointsSettings.pointsName}
            </p>
            <p className="font-display font-extrabold text-3xl mt-0.5 tabular-nums">
              {activeLoyaltyUser.availablePoints.toLocaleString()}{' '}
              <span className="text-sm font-semibold text-emerald-100">pts</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRewards}
            className="px-3.5 py-2 rounded-xl bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer shrink-0"
          >
            Redeem
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/15 text-xs tabular-nums">
          <span>
            Earned:{' '}
            <strong className="text-white">+{activeLoyaltyUser.totalEarned.toLocaleString()}</strong>
          </span>
          <span>
            Redeemed:{' '}
            <strong className="text-white">-{activeLoyaltyUser.totalRedeemed.toLocaleString()}</strong>
          </span>
          <span className="text-emerald-100">{pointsSettings.pointsExpiration}</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'Earned', label: 'Earned (+)' },
            { id: 'Redeemed', label: 'Redeemed (-)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-green-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Transactions List */}
      {userTxs.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
          No matching points transactions found.
        </div>
      ) : (
        <div className="space-y-2">
          {userTxs.map((tx) => {
            const positive = tx.points >= 0;
            return (
              <div
                key={tx.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 leading-snug">
                    {tx.description}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {tx.type} · {tx.date}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p
                    className={`font-display font-extrabold text-sm ${
                      positive ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {positive ? `+${tx.points}` : tx.points} pts
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Bal: {tx.balanceAfter.toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6.5 Rewards Marketplace
// ============================================================================

type RewardFilterTab = 'all' | 'affordable' | 'Coffee' | 'Food' | 'Wellness' | 'nearby';

export const UserRewardsMarketplaceView: React.FC<{
  onBack: () => void;
  onSelectReward: (rewardId: string) => void;
  onOpenMyRewards: () => void;
}> = ({ onBack, onSelectReward, onOpenMyRewards }) => {
  const { pointsSettings, rewards, vouchers, activeLoyaltyUser } = useLoyaltyPrototype();
  const [activeFilter, setActiveFilter] = useState<RewardFilterTab>('all');

  const availableVouchersCount = useMemo(
    () =>
      vouchers.filter(
        (v) => v.userId === activeLoyaltyUser.userId && v.status === 'Available'
      ).length,
    [vouchers, activeLoyaltyUser.userId]
  );

  const approvedRewards = useMemo(
    () => rewards.filter((r) => r.status === 'Approved'),
    [rewards]
  );

  const filteredRewards = useMemo(() => {
    let list = approvedRewards;
    if (activeFilter === 'affordable') {
      list = list.filter((r) => activeLoyaltyUser.availablePoints >= r.requiredPoints);
    } else if (activeFilter === 'Coffee' || activeFilter === 'Food' || activeFilter === 'Wellness') {
      list = list.filter((r) => r.categoryTag === activeFilter);
    } else if (activeFilter === 'nearby') {
      list = [...list]
        .filter((r) => r.distanceKm <= 2.2)
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return list;
  }, [approvedRewards, activeFilter, activeLoyaltyUser.availablePoints]);

  const filterOptions: { id: RewardFilterTab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'affordable', label: 'You Can Afford' },
    { id: 'Coffee', label: 'Coffee' },
    { id: 'Food', label: 'Food' },
    { id: 'Wellness', label: 'Wellness' },
    { id: 'nearby', label: 'Nearby' },
  ];

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Rewards Marketplace"
        subtitle={`${approvedRewards.length} active partner rewards`}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={onOpenMyRewards}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>My Rewards ({availableVouchersCount})</span>
          </button>
        }
      />

      {/* Green Points Balance Strip */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-green-700 text-white p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-emerald-100 font-semibold uppercase">
            Available Balance
          </p>
          <p className="font-display font-extrabold text-2xl tabular-nums">
            {activeLoyaltyUser.availablePoints.toLocaleString()}{' '}
            <span className="text-xs font-semibold text-emerald-100">
              {pointsSettings.pointsName}
            </span>
          </p>
        </div>
        <Coins className="w-7 h-7 text-emerald-200 shrink-0" />
      </div>

      {/* Horizontal Filter Bar */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {filterOptions.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setActiveFilter(opt.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer ${
              activeFilter === opt.id
                ? 'bg-green-600 border-green-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Rewards Grid */}
      {filteredRewards.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
          <Gift className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            No rewards match this filter right now.
          </p>
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="text-xs font-bold text-green-700 hover:underline cursor-pointer"
          >
            Show All Rewards
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRewards.map((reward) => {
            const affordable = activeLoyaltyUser.availablePoints >= reward.requiredPoints;
            const deficit = Math.max(0, reward.requiredPoints - activeLoyaltyUser.availablePoints);
            return (
              <button
                key={reward.id}
                type="button"
                onClick={() => onSelectReward(reward.id)}
                className="w-full text-left rounded-2xl bg-white border border-slate-200 overflow-hidden hover:border-green-500 transition-colors cursor-pointer"
              >
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  <SafeImage
                    src={reward.image}
                    alt={reward.name}
                    fallbackTitle={reward.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-slate-900/80 text-white text-xs font-bold tabular-nums">
                    {reward.requiredPoints.toLocaleString()} pts
                  </div>
                </div>
                <div className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-green-700 truncate">
                        {reward.merchantName} · {reward.categoryTag}
                      </p>
                      <h3 className="font-display font-bold text-sm text-slate-900 mt-0.5 leading-snug">
                        {reward.name}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-slate-400 line-through tabular-nums shrink-0">
                      ${reward.originalPrice.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-green-600 shrink-0" />
                      <span className="truncate">
                        {reward.nearestBranch} · {reward.distanceKm.toFixed(1)} km
                      </span>
                    </span>
                    <span
                      className={`font-bold shrink-0 tabular-nums ${
                        reward.availableQuantity <= 0
                          ? 'text-rose-600'
                          : affordable
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {reward.availableQuantity <= 0
                        ? 'Sold out'
                        : affordable
                        ? `${reward.availableQuantity} left · Ready`
                        : `${reward.availableQuantity} left · Need ${deficit} pts`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6.6 Reward Detail Page
// ============================================================================

export const UserRewardDetailView: React.FC<{
  rewardId: string;
  onBack: () => void;
  onOpenMyRewards: () => void;
  onOpenEarnPoints: () => void;
}> = ({ rewardId, onBack, onOpenMyRewards, onOpenEarnPoints }) => {
  const { pointsSettings, rewards, activeLoyaltyUser, redeemUserReward } =
    useLoyaltyPrototype();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemedVoucherCode, setRedeemedVoucherCode] = useState<string | null>(null);

  const reward: LoyaltyReward | undefined = rewards.find((r) => r.id === rewardId);

  if (!reward || reward.status !== 'Approved') {
    return (
      <div className="px-3.5 pt-3 pb-6 space-y-4">
        <MobileBackHeader title="Reward Detail" onBack={onBack} />
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-900">Reward Currently Unavailable</p>
          <p className="text-xs text-slate-500">
            This reward may have been deactivated or removed from the catalog.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
          >
            Back to Rewards
          </button>
        </div>
      </div>
    );
  }

  const availablePoints = activeLoyaltyUser.availablePoints;
  const remainingNeeded = Math.max(0, reward.requiredPoints - availablePoints);
  const hasEnoughPoints = availablePoints >= reward.requiredPoints;
  const inStock = reward.availableQuantity > 0;
  const canRedeem = pointsSettings.enabled && hasEnoughPoints && inStock;

  const handleConfirmRedeem = () => {
    setRedeemError(null);
    const res = redeemUserReward(reward.id, activeLoyaltyUser.userId);
    setConfirmOpen(false);
    if (!res.ok || !res.voucher) {
      setRedeemError(res.error ?? 'Could not complete redemption.');
      return;
    }
    setRedeemedVoucherCode(res.voucher.voucherCode);
  };

  return (
    <div className="px-3.5 pt-3 pb-8 space-y-4">
      <MobileBackHeader
        title="Reward Detail"
        subtitle={reward.merchantName}
        onBack={onBack}
      />

      {/* Hero Reward Card */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
          <SafeImage
            src={reward.image}
            alt={reward.name}
            fallbackTitle={reward.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold tabular-nums">
            {reward.requiredPoints.toLocaleString()} {pointsSettings.pointsName}
          </div>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <p className="text-xs font-semibold text-green-700">
              {reward.merchantName} · {reward.categoryTag} · Value ${reward.originalPrice.toFixed(2)}
            </p>
            <h2 className="font-display font-extrabold text-lg text-slate-900 mt-1">
              {reward.name}
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {reward.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Validity Period</p>
              <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                {reward.validFrom} – {reward.validUntil}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Availability</p>
              <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                {reward.availableQuantity} of {reward.totalQuantity} left
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Points Check & Redemption Action */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3 tabular-nums">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[10px] uppercase text-slate-500 font-semibold">Required Points</p>
            <p className="font-display font-extrabold text-lg text-slate-900 mt-0.5">
              {reward.requiredPoints.toLocaleString()} pts
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-[10px] uppercase text-emerald-700 font-semibold">
              Your Available Points
            </p>
            <p className="font-display font-extrabold text-lg text-emerald-800 mt-0.5">
              {availablePoints.toLocaleString()} pts
            </p>
          </div>
        </div>

        {!hasEnoughPoints && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-amber-900">
                Remaining Points Needed: {remainingNeeded.toLocaleString()} pts
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Check in daily or complete activities to reach {reward.requiredPoints} pts.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenEarnPoints}
              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              Earn Points
            </button>
          </div>
        )}

        {redeemError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {redeemError}
          </div>
        )}

        {redeemedVoucherCode ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <p className="font-display font-bold text-sm">
                Voucher Generated Successfully!
              </p>
            </div>
            <p className="text-xs text-emerald-900">
              Voucher Code:{' '}
              <span className="font-mono font-extrabold">{redeemedVoucherCode}</span>
            </p>
            <button
              type="button"
              onClick={onOpenMyRewards}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
            >
              View Voucher & QR in My Rewards →
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!canRedeem}
            onClick={() => setConfirmOpen(true)}
            className="w-full min-h-[46px] py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-bold cursor-pointer transition-colors"
          >
            {!pointsSettings.enabled
              ? 'Loyalty System Paused'
              : !inStock
              ? 'Out of Stock'
              : !hasEnoughPoints
              ? `Need ${remainingNeeded} More Points`
              : `Redeem for ${reward.requiredPoints.toLocaleString()} pts`}
          </button>
        )}
      </div>

      {/* How It Works */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <h3 className="font-display font-bold text-sm text-slate-900">How It Works</h3>
        <ol className="space-y-2">
          {reward.howItWorks.map((step, i) => (
            <li key={step} className="flex items-start gap-2.5 text-xs text-slate-700">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                {i + 1}
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Applicable Branches */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-slate-900">
            Applicable Branches
          </h3>
          <span className="text-[11px] font-semibold text-emerald-700">
            Nearest: {reward.distanceKm.toFixed(1)} km
          </span>
        </div>
        <div className="space-y-1.5">
          {reward.applicableBranches.map((branch) => {
            const isNearest = branch === reward.nearestBranch;
            return (
              <div
                key={branch}
                className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                  isNearest
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Store className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  <span className="truncate">{branch}</span>
                </span>
                {isNearest && (
                  <span className="text-[10px] font-bold text-emerald-700 shrink-0">
                    Nearest Branch
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Reward Redemption"
        >
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-base text-slate-900">
                Confirm Redemption
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Redeem <strong>{reward.name}</strong> at {reward.merchantName}?
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Points to Deduct</span>
                <span className="font-bold text-rose-600">
                  -{reward.requiredPoints.toLocaleString()} pts
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Balance After Redemption</span>
                <span className="font-bold text-slate-900">
                  {(availablePoints - reward.requiredPoints).toLocaleString()} pts
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRedeem}
                className="py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Redeem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6.7 My Rewards (Vouchers) Page
// ============================================================================

export const UserMyRewardsView: React.FC<{
  onBack: () => void;
  onOpenMarketplace: () => void;
}> = ({ onBack, onOpenMarketplace }) => {
  const { vouchers, activeLoyaltyUser } = useLoyaltyPrototype();
  const [tab, setTab] = useState<LoyaltyVoucherStatus>('Available');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const userVouchers = useMemo(
    () => vouchers.filter((v) => v.userId === activeLoyaltyUser.userId),
    [vouchers, activeLoyaltyUser.userId]
  );

  const counts = useMemo(
    () => ({
      Available: userVouchers.filter((v) => v.status === 'Available').length,
      Redeemed: userVouchers.filter((v) => v.status === 'Redeemed').length,
      Expired: userVouchers.filter((v) => v.status === 'Expired').length,
    }),
    [userVouchers]
  );

  const visibleVouchers = useMemo(
    () => userVouchers.filter((v) => v.status === tab),
    [userVouchers, tab]
  );

  const copyCode = (id: string, code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="My Rewards"
        subtitle={`${userVouchers.length} total vouchers`}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={onOpenMarketplace}
            className="px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            + Get Rewards
          </button>
        }
      />

      {/* Tabs: Available / Redeemed / Expired */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70">
        {(['Available', 'Redeemed', 'Expired'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setTab(status)}
            className={`py-2 rounded-xl text-xs font-bold transition-colors tabular-nums cursor-pointer ${
              tab === status
                ? 'bg-white text-green-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {status} ({counts[status]})
          </button>
        ))}
      </div>

      {visibleVouchers.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2.5">
          <Ticket className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            No {tab.toLowerCase()} reward vouchers right now.
          </p>
          {tab === 'Available' && (
            <button
              type="button"
              onClick={onOpenMarketplace}
              className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
            >
              Browse Rewards Marketplace
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleVouchers.map((voucher) => {
            const isAvailable = voucher.status === 'Available';
            const isRedeemed = voucher.status === 'Redeemed';
            return (
              <div
                key={voucher.id}
                className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs"
              >
                {/* Voucher Header */}
                <div
                  className={`px-4 py-3 flex items-start justify-between gap-2 border-b ${
                    isAvailable
                      ? 'bg-emerald-50/70 border-emerald-100'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-green-700 truncate">
                      {voucher.merchantName}
                    </p>
                    <h3 className="font-display font-bold text-sm text-slate-900 leading-snug">
                      {voucher.rewardName}
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                      isAvailable
                        ? 'bg-emerald-600 text-white'
                        : isRedeemed
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {voucher.status}
                  </span>
                </div>

                {/* QR & Voucher Code Body */}
                <div className="p-4 flex items-center gap-4">
                  <div
                    className={`shrink-0 ${
                      !isAvailable ? 'opacity-45 grayscale' : ''
                    }`}
                  >
                    <LoyaltyQrCode
                      value={voucher.qrPayload || voucher.voucherCode}
                      size={104}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="text-[10px] uppercase font-semibold text-slate-400">
                        Voucher Code
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono font-extrabold text-sm text-slate-900 tracking-wide">
                          {voucher.voucherCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCode(voucher.id, voucher.voucherCode)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                          aria-label="Copy voucher code"
                        >
                          {copiedId === voucher.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-green-600 shrink-0" />
                        <span className="truncate">
                          {voucher.redeemedBranch || voucher.applicableBranch}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {isRedeemed && voucher.redeemedAt
                            ? `Redeemed ${voucher.redeemedAt}`
                            : `Expires ${voucher.expirationDate}`}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Instructions */}
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Instructions:</strong> {voucher.instructions}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
