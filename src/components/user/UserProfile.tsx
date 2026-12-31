import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  Bookmark,
  Calendar,
  CalendarCheck,
  Check,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  Gift,
  Globe,
  History,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Share2,
  Shield,
  Sparkles,
  Star,
  Ticket,
  TrendingUp,
  Type,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import {
  getCheckinValidityStatus,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { LANGUAGE_LABELS, t } from '../../logic/i18n';
import { Language } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';
import {
  UserCouponRedemptionView,
  UserEarnScoresView,
  UserInviteFriendsView,
  UserMyCampaignsView,
  UserMyCommentsView,
  UserMyRewardsView,
  UserMyScoresView,
} from './UserCampaignFlows';
import {
  UserDailyCheckinView,
  UserEarnPointsView,
  UserMyRewardsView as UserLoyaltyMyRewardsView,
  UserPointsHistoryView,
  UserRewardDetailView,
  UserRewardsMarketplaceView,
} from './UserLoyaltyViews';

type ProfileSubView =
  | 'overview'
  | 'checkin'
  | 'earn_points'
  | 'reviews'
  | 'saved'
  | 'recently_viewed'
  | 'rewards'
  | 'reward_detail'
  | 'my_rewards'
  | 'invite'
  | 'membership'
  | 'points_history'
  | 'notifications'
  | 'settings'
  | 'my_campaigns'
  | 'my_scores'
  | 'my_comments'
  | 'campaign_rewards'
  | 'coupon_detail'
  | 'earn_scores'
  | 'invite_friends';

export const UserProfile: React.FC<{
  initialSubView?: string;
  onOpenMerchant: (merchantId: string) => void;
  onOpenBookings: () => void;
  onOpenWallet: () => void;
  onOpenCommunity: () => void;
  onExploreShops?: () => void;
  onOpenCampaign?: (campaignId: string) => void;
  onOpenBoostCampaign?: (campaignId: string) => void;
}> = ({
  initialSubView = 'overview',
  onOpenMerchant,
  onOpenBookings,
  onOpenWallet,
  onOpenCommunity,
  onExploreShops,
  onOpenCampaign,
  onOpenBoostCampaign,
}) => {
  const {
    state,
    language,
    setLanguage,
    userSession,
    userAuthAccounts,
    userMeData,
    loginAsUser,
    logoutUser,
    toggleSavedShop,
    updateCurrentUserProfile,
    updateUserPreferences,
    markNotificationRead,
    markAllNotificationsRead,
    showToast,
  } = useTopGo();

  const {
    pointsSettings,
    checkinConfig,
    checkinSimulatedDate,
    earningMethods,
    membershipLevels,
    rewards: loyaltyRewards,
    vouchers: loyaltyVouchers,
    activeLoyaltyUser,
    getUserMembershipStatus,
  } = useLoyaltyPrototype();

  const {
    currentUser: campaignUser,
    participations: campaignParticipations,
    comments: campaignComments,
    coupons: campaignCoupons,
    scoreRules: campaignScoreRules,
    getUserDailyCommentStats,
  } = useCampaignRewards();

  const [selectedCouponId, setSelectedCouponId] = useState<string>('');
  const [subView, setSubView] = useState<ProfileSubView>(
    (initialSubView as ProfileSubView) || 'overview'
  );

  useEffect(() => {
    if (initialSubView) {
      setSubView(initialSubView as ProfileSubView);
    }
  }, [initialSubView]);

  const currentUser =
    userSession?.user ??
    state.users.find((u) => u.id === state.currentUserId) ??
    state.users[0];

  const [selectedRewardId, setSelectedRewardId] = useState<string>('');
  const [editName, setEditName] = useState(currentUser?.name ?? '');
  const [editEmail, setEditEmail] = useState(currentUser?.email ?? '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone ?? '');
  const [editCity, setEditCity] = useState(currentUser?.city ?? 'Phnom Penh');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.name);
      setEditEmail(currentUser.email);
      setEditPhone(currentUser.phone);
      setEditCity(currentUser.city);
    }
  }, [currentUser]);

  const membershipStatus = useMemo(
    () => getUserMembershipStatus(activeLoyaltyUser.availablePoints),
    [getUserMembershipStatus, activeLoyaltyUser.availablePoints]
  );

  const savedMerchants = useMemo(
    () =>
      state.merchants.filter(
        (m) => m.status === 'active' && (currentUser?.savedShopIds ?? []).includes(m.id)
      ),
    [state.merchants, currentUser?.savedShopIds]
  );

  const recentlyViewedMerchants = useMemo(() => {
    const items = userMeData?.recentlyViewed ?? [];
    return items
      .map((item) => ({
        viewedAt: item.viewedAt,
        merchant: state.merchants.find((m) => m.id === item.merchantId && m.status === 'active'),
      }))
      .filter((x): x is { viewedAt: string; merchant: NonNullable<typeof x.merchant> } =>
        Boolean(x.merchant)
      );
  }, [userMeData?.recentlyViewed, state.merchants]);

  const myReviews = useMemo(
    () =>
      userMeData?.myReviews ??
      state.reviews.filter((r) => r.userId === currentUser?.id),
    [userMeData?.myReviews, state.reviews, currentUser?.id]
  );

  const myBookingsCount = userMeData?.bookings.length ?? currentUser?.bookingsCount ?? 0;
  const myVouchersCount = userMeData?.vouchers.length ?? 0;
  const loyaltyAvailableVouchersCount = useMemo(
    () =>
      loyaltyVouchers.filter(
        (v) => v.userId === activeLoyaltyUser.userId && v.status === 'Available'
      ).length,
    [loyaltyVouchers, activeLoyaltyUser.userId]
  );
  const approvedRewardsCount = useMemo(
    () => loyaltyRewards.filter((r) => r.status === 'Approved').length,
    [loyaltyRewards]
  );
  const myPoints = activeLoyaltyUser.availablePoints;
  const dailyCheckinRule = earningMethods.find((m) => m.methodKey === 'daily_checkin');
  const checkinValidity = getCheckinValidityStatus(checkinConfig, checkinSimulatedDate);
  const referralRule = earningMethods.find((m) => m.methodKey === 'referral');
  const prefs = userMeData?.preferences ?? {
    bookingUpdates: true,
    dealUpdates: true,
    communityUpdates: true,
    platformAnnouncements: true,
    profileVisibility: 'public' as const,
    showSavedInProfile: true,
    showActivityStats: true,
    fontPreference: 'default' as const,
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateCurrentUserProfile({
      name: editName,
      email: editEmail,
      phone: editPhone,
      city: editCity,
    });
    setSavingProfile(false);
    if (!res.ok) {
      showToast(res.error ?? 'Failed to update profile.');
      return;
    }
    showToast('Profile saved.');
  };

  const renderBackHeader = (title: string) => (
    <div className="flex items-center gap-2 pb-2 border-b border-slate-200 mb-3">
      <button
        type="button"
        onClick={() => setSubView('overview')}
        className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 cursor-pointer"
        aria-label="Back to Profile"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <h1 className="font-display font-bold text-base text-slate-900">{title}</h1>
    </div>
  );

  // =========================================================================
  // SUB-VIEWS
  // =========================================================================

  if (subView === 'checkin') {
    return (
      <UserDailyCheckinView
        onBack={() => setSubView('overview')}
        onOpenEarnPoints={() => setSubView('earn_points')}
        onOpenRewards={() => setSubView('rewards')}
      />
    );
  }

  if (subView === 'earn_points') {
    return (
      <UserEarnPointsView
        onBack={() => setSubView('overview')}
        onOpenCheckin={() => setSubView('checkin')}
        onOpenInvite={() => setSubView('invite')}
        onOpenExploreShops={onExploreShops}
      />
    );
  }

  if (subView === 'rewards') {
    return (
      <UserRewardsMarketplaceView
        onBack={() => setSubView('overview')}
        onSelectReward={(id) => {
          setSelectedRewardId(id);
          setSubView('reward_detail');
        }}
        onOpenMyRewards={() => setSubView('my_rewards')}
      />
    );
  }

  if (subView === 'reward_detail') {
    return (
      <UserRewardDetailView
        rewardId={selectedRewardId}
        onBack={() => setSubView('rewards')}
        onOpenMyRewards={() => setSubView('my_rewards')}
        onOpenEarnPoints={() => setSubView('earn_points')}
      />
    );
  }

  if (subView === 'my_rewards') {
    return (
      <UserLoyaltyMyRewardsView
        onBack={() => setSubView('overview')}
        onOpenMarketplace={() => setSubView('rewards')}
      />
    );
  }

  if (subView === 'my_campaigns') {
    return (
      <UserMyCampaignsView
        onBack={() => setSubView('overview')}
        onOpenCampaign={(id) => onOpenCampaign?.(id)}
        onOpenBoost={(id) => onOpenBoostCampaign?.(id)}
      />
    );
  }

  if (subView === 'my_scores') {
    return (
      <UserMyScoresView
        onBack={() => setSubView('overview')}
        onOpenEarnScores={() => setSubView('earn_scores')}
      />
    );
  }

  if (subView === 'my_comments') {
    return (
      <UserMyCommentsView
        onBack={() => setSubView('overview')}
        onOpenCampaign={(id) => onOpenCampaign?.(id)}
      />
    );
  }

  if (subView === 'campaign_rewards') {
    return (
      <UserMyRewardsView
        onBack={() => setSubView('overview')}
        onOpenCoupon={(couponId) => {
          setSelectedCouponId(couponId);
          setSubView('coupon_detail');
        }}
      />
    );
  }

  if (subView === 'coupon_detail') {
    return (
      <UserCouponRedemptionView
        couponId={selectedCouponId}
        onBack={() => setSubView('campaign_rewards')}
      />
    );
  }

  if (subView === 'earn_scores') {
    return (
      <UserEarnScoresView
        onBack={() => setSubView('overview')}
        onOpenInvite={() => setSubView('invite_friends')}
        onBrowseCampaigns={() => setSubView('my_campaigns')}
      />
    );
  }

  if (subView === 'invite_friends') {
    return <UserInviteFriendsView onBack={() => setSubView('overview')} />;
  }

  if (subView === 'invite') {
    const refCode = `TOPGO-${activeLoyaltyUser.userId.toUpperCase()}`;
    const enabled = pointsSettings.enabled && Boolean(referralRule?.enabled);
    return (
      <div className="px-3.5 pt-3 space-y-3.5">
        {renderBackHeader(t(language, 'inviteFriend'))}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-slate-900">Referral Program</h2>
            <StatusLabel status={enabled ? 'active' : 'pending'} />
          </div>
          {!enabled ? (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Referral rewards are currently paused in Platform CMS.
            </div>
          ) : (
            <p className="text-xs text-slate-700 leading-relaxed">
              Earn <strong>+{referralRule?.referrerReward ?? 50} pts</strong> when your friend
              registers, your friend receives{' '}
              <strong>+{referralRule?.newUserReward ?? 30} pts</strong>, plus{' '}
              <strong>+{referralRule?.qualifyingActivityBonus ?? 25} pts</strong> bonus on first
              activity ({referralRule?.qualifyingActivityRule}).
            </p>
          )}

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Your Invite Code</p>
              <p className="font-mono font-bold text-sm text-slate-900">{refCode}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(refCode);
                showToast('Referral code copied!');
              }}
              className="px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Copy</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'membership') {
    const sortedLevels = [...membershipLevels].sort((a, b) => a.displayOrder - b.displayOrder);
    return (
      <div className="px-3.5 pt-3 pb-6 space-y-3.5">
        {renderBackHeader(t(language, 'vipMembership'))}

        <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] text-emerald-100 uppercase font-semibold">
                Your Current Tier
              </p>
              <h2 className="font-display font-extrabold text-xl">
                {membershipStatus.currentLevel.name}
              </h2>
            </div>
            <Crown className="w-7 h-7 text-amber-300" />
          </div>
          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-300 transition-all"
              style={{ width: `${membershipStatus.progressPct}%` }}
            />
          </div>
          <p className="text-xs text-emerald-100 tabular-nums">
            {membershipStatus.nextLevel
              ? `${membershipStatus.pointsToNext} more pts to reach ${membershipStatus.nextLevel.name} (${membershipStatus.nextLevel.pointsThreshold.toLocaleString()} pts)`
              : 'You have unlocked the highest TopGo Membership tier!'}
          </p>
        </div>

        <div className="space-y-2.5">
          {sortedLevels.map((lvl) => {
            const isCurrent = lvl.id === membershipStatus.currentLevel.id;
            return (
              <div
                key={lvl.id}
                className={`rounded-2xl border p-4 space-y-2 ${
                  isCurrent ? 'border-green-600 bg-emerald-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-500" />
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      {lvl.name}
                    </h3>
                  </div>
                  <span
                    className={`text-[11px] font-bold ${
                      isCurrent
                        ? 'text-emerald-700'
                        : lvl.status === 'Active'
                        ? 'text-slate-500'
                        : 'text-slate-400'
                    }`}
                  >
                    {isCurrent ? 'Current Tier' : lvl.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 tabular-nums">
                  Threshold: <strong>{lvl.pointsThreshold.toLocaleString()} points</strong>
                </p>
                <ul className="text-xs text-slate-700 space-y-1 list-disc pl-4">
                  {lvl.benefits.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (subView === 'points_history') {
    return (
      <UserPointsHistoryView
        onBack={() => setSubView('overview')}
        onOpenRewards={() => setSubView('rewards')}
      />
    );
  }

  if (subView === 'saved') {
    return (
      <div className="px-3.5 pt-3 space-y-3">
        {renderBackHeader(t(language, 'savedPlaces'))}
        {savedMerchants.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
            You have no saved shops yet.
          </div>
        ) : (
          savedMerchants.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => onOpenMerchant(m.id)}
                className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <SafeImage
                    src={m.photos.find((p) => p.id === m.coverPhotoId)?.url ?? m.photos[0]?.url}
                    alt={m.name}
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-xs text-slate-900 truncate">{m.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{m.district}</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => toggleSavedShop(m.id)}
                className="text-xs font-semibold text-rose-600 shrink-0 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>
    );
  }

  if (subView === 'recently_viewed') {
    return (
      <div className="px-3.5 pt-3 space-y-3">
        {renderBackHeader(t(language, 'recentlyViewed'))}
        {recentlyViewedMerchants.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
            Open any shop detail page to track recently viewed places here.
          </div>
        ) : (
          recentlyViewedMerchants.map(({ merchant, viewedAt }) => (
            <button
              key={merchant.id}
              type="button"
              onClick={() => onOpenMerchant(merchant.id)}
              className="w-full text-left rounded-2xl bg-white border border-slate-200 p-3 flex items-center gap-3 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <SafeImage
                  src={
                    merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
                    merchant.photos[0]?.url
                  }
                  alt={merchant.name}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display font-bold text-xs text-slate-900 truncate">
                  {merchant.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {merchant.district} · Viewed {viewedAt}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    );
  }

  if (subView === 'reviews') {
    return (
      <div className="px-3.5 pt-3 space-y-3">
        {renderBackHeader(t(language, 'myReviews'))}
        {myReviews.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
            You have not published any shop reviews yet.
          </div>
        ) : (
          myReviews.map((rev) => {
            const shop = state.merchants.find((m) => m.id === rev.merchantId);
            return (
              <div
                key={rev.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => shop && onOpenMerchant(shop.id)}
                    className="font-display font-bold text-xs text-slate-900 hover:text-green-700 cursor-pointer"
                  >
                    {shop?.name ?? rev.merchantId}
                  </button>
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {rev.rating}
                  </span>
                </div>
                <p className="text-xs text-slate-700">{rev.comment}</p>
                <p className="text-[10px] text-slate-400">{rev.createdAt}</p>
              </div>
            );
          })
        )}
      </div>
    );
  }

  if (subView === 'notifications') {
    const notifs = userMeData?.notifications ?? state.notifications;
    const announcements = userMeData?.platformAnnouncements ?? [];
    return (
      <div className="px-3.5 pt-3 space-y-3">
        {renderBackHeader(t(language, 'notifications'))}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="text-xs font-semibold text-green-700 cursor-pointer"
          >
            {t(language, 'markAllRead')}
          </button>
        </div>
        {announcements.map((a) => (
          <div key={a.id} className="rounded-2xl bg-orange-50 border border-orange-200 p-3">
            <p className="text-xs font-bold text-slate-900">{a.title}</p>
            <p className="text-xs text-slate-600 mt-0.5">{a.body}</p>
          </div>
        ))}
        {notifs.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => markNotificationRead(n.id)}
            className={`w-full text-left rounded-2xl border p-3 cursor-pointer ${
              n.read ? 'bg-white border-slate-200' : 'bg-green-50 border-green-200'
            }`}
          >
            <p className="text-xs font-bold text-slate-900">{n.title}</p>
            <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>
            <p className="text-[10px] text-slate-400 mt-1">{n.createdAt}</p>
          </button>
        ))}
      </div>
    );
  }

  if (subView === 'settings') {
    return (
      <div className="px-3.5 pt-3 space-y-4">
        {renderBackHeader(t(language, 'settings'))}

        {/* Account Details Form */}
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-slate-900">{t(language, 'accountSettings')}</p>
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            placeholder="Full name"
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="email"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
            placeholder="Email"
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="tel"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            placeholder="Phone"
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <select
            value={editCity}
            onChange={(e) => setEditCity(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs bg-white"
          >
            {state.platformSettings.locations
              .filter((l) => l.status === 'active')
              .map((l) => (
                <option key={l.id} value={l.city}>
                  {l.city}
                </option>
              ))}
          </select>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
          >
            {savingProfile ? 'Saving...' : 'Save Account Details'}
          </button>
        </form>

        {/* Language */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-green-600" />
            <span>{t(language, 'languageSettings')}</span>
          </p>
          <div className="grid grid-cols-3 gap-2">
            {state.platformSettings.enabledLanguages.map((lng: Language) => (
              <button
                key={lng}
                type="button"
                onClick={() => {
                  setLanguage(lng);
                  void updateCurrentUserProfile({ language: lng });
                }}
                className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  language === lng
                    ? 'bg-green-600 border-green-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {LANGUAGE_LABELS[lng]}
              </button>
            ))}
          </div>
        </div>

        {/* Display Font Toggle (Default vs Dedicated Khmer Font) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-green-600" />
              <span>{t(language, 'fontSettings')}</span>
            </p>
            <span className="font-preview-khmer text-[11px] text-slate-500">
              សួស្តី TopGo
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            {t(language, 'fontSettingsHint')}
          </p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t(language, 'fontSettings')}>
            {(
              [
                { id: 'default', label: t(language, 'defaultFont') },
                { id: 'khmer', label: t(language, 'khmerFont') },
              ] as const
            ).map((opt) => {
              const selected = (prefs.fontPreference ?? 'default') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    void updateUserPreferences({ fontPreference: opt.id }).then((res) => {
                      if (res.ok) {
                        showToast(
                          opt.id === 'khmer'
                            ? 'Khmer font (Kantumruy Pro) enabled.'
                            : 'Default font restored.'
                        );
                      } else {
                        showToast(res.error ?? 'Failed to update font preference.');
                      }
                    });
                  }}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    opt.id === 'khmer' ? 'font-preview-khmer' : ''
                  } ${
                    selected
                      ? 'bg-green-600 border-green-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-green-600" />
            <span>{t(language, 'notificationSettings')}</span>
          </p>
          {(
            [
              { key: 'bookingUpdates', label: 'Booking status updates' },
              { key: 'dealUpdates', label: 'Deals & voucher alerts' },
              { key: 'communityUpdates', label: 'Community likes & comments' },
              { key: 'platformAnnouncements', label: 'Platform announcements' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between text-xs text-slate-700 cursor-pointer py-1"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) =>
                  void updateUserPreferences({ [item.key]: e.target.checked })
                }
                className="accent-green-600 w-4 h-4"
              />
            </label>
          ))}
        </div>

        {/* Privacy Preferences */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-green-600" />
            <span>{t(language, 'privacySettings')}</span>
          </p>
          <select
            value={prefs.profileVisibility}
            onChange={(e) =>
              void updateUserPreferences({
                profileVisibility: e.target.value as 'public' | 'friends_only' | 'private',
              })
            }
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="public">Public Community Profile</option>
            <option value="friends_only">Friends Only</option>
            <option value="private">Private Profile</option>
          </select>
          <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer py-1">
            <span>Show saved places count on profile</span>
            <input
              type="checkbox"
              checked={prefs.showSavedInProfile}
              onChange={(e) =>
                void updateUserPreferences({ showSavedInProfile: e.target.checked })
              }
              className="accent-green-600 w-4 h-4"
            />
          </label>
        </div>

        {/* Switch Account & Sign Out */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
          <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-green-600" />
            <span>{t(language, 'switchUser')}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {userAuthAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => void loginAsUser(acc.id)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  acc.id === currentUser.id
                    ? 'bg-green-600 border-green-600 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {acc.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void logoutUser()}
            className="w-full py-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t(language, 'logout')}</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // OVERVIEW HUB
  // =========================================================================
  const menuRow = (
    icon: React.ReactNode,
    label: string,
    badge: string | null,
    onClick: () => void
  ) => (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
    >
      <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-800">
        <span className="text-green-600">{icon}</span>
        <span>{label}</span>
      </span>
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
        {badge && <span className="font-semibold text-slate-600 tabular-nums">{badge}</span>}
        <ChevronRight className="w-4 h-4" />
      </span>
    </button>
  );

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      {/* 6.1 Profile Identity & Green Points Summary Card */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
                {activeLoyaltyUser.avatarInitials}
              </div>
              <div className="min-w-0">
                <h1 className="font-display font-extrabold text-base text-slate-900 truncate">
                  {activeLoyaltyUser.name}
                </h1>
                <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-green-600" />
                  <span>{activeLoyaltyUser.city}</span>
                  <span>·</span>
                  <span>{membershipStatus.currentLevel.name} Member</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSubView('membership')}
              className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{membershipStatus.currentLevel.name}</span>
            </button>
          </div>

          {/* Green Available Points Hero Banner */}
          <div className="rounded-2xl bg-gradient-to-br from-emerald-700 via-green-700 to-emerald-800 text-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-100 font-semibold">
                  Available {pointsSettings.pointsName}
                </p>
                <p className="font-display font-extrabold text-3xl tabular-nums mt-0.5">
                  {myPoints.toLocaleString()}{' '}
                  <span className="text-xs font-semibold text-emerald-100">pts</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSubView('rewards')}
                  className="px-3 py-2 rounded-xl bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
                >
                  Rewards
                </button>
                <button
                  type="button"
                  onClick={() => setSubView('points_history')}
                  className="px-2.5 py-2 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold hover:bg-white/25 cursor-pointer"
                >
                  History
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-emerald-100 tabular-nums">
                <span>Tier: {membershipStatus.currentLevel.name}</span>
                <span>
                  {membershipStatus.nextLevel
                    ? `${membershipStatus.pointsToNext} pts to ${membershipStatus.nextLevel.name}`
                    : 'Top Tier Unlocked'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all"
                  style={{ width: `${membershipStatus.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick Stats: Saved Places, Reviews, Bookings, Coupons */}
          <div className="grid grid-cols-4 gap-2 pt-1 text-center tabular-nums">
            <button
              type="button"
              onClick={() => setSubView('saved')}
              className="py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              <p className="font-display font-extrabold text-sm text-slate-900">
                {savedMerchants.length}
              </p>
              <p className="text-[10px] text-slate-500 truncate">{t(language, 'savedPlaces')}</p>
            </button>
            <button
              type="button"
              onClick={() => setSubView('reviews')}
              className="py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              <p className="font-display font-extrabold text-sm text-slate-900">
                {myReviews.length}
              </p>
              <p className="text-[10px] text-slate-500 truncate">{t(language, 'reviews')}</p>
            </button>
            <button
              type="button"
              onClick={onOpenBookings}
              className="py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              <p className="font-display font-extrabold text-sm text-slate-900">
                {myBookingsCount}
              </p>
              <p className="text-[10px] text-slate-500 truncate">{t(language, 'bookings')}</p>
            </button>
            <button
              type="button"
              onClick={() => setSubView('my_rewards')}
              className="py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              <p className="font-display font-extrabold text-sm text-emerald-700">
                {myVouchersCount + loyaltyAvailableVouchersCount}
              </p>
              <p className="text-[10px] text-slate-500 truncate">Coupons</p>
            </button>
          </div>
        </div>
      </div>

      {/* Prominent Daily Check-in Card */}
      <div className="rounded-2xl bg-white border border-emerald-200 p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display font-bold text-sm text-slate-900">
                  {t(language, 'dailyCheckin')}
                </h2>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600 tabular-nums">
                  <Flame className="w-3.5 h-3.5" />
                  {activeLoyaltyUser.consecutiveDays}d
                </span>
              </div>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {checkinValidity === 'inactive'
                  ? 'Daily Check-in is paused'
                  : checkinValidity === 'expired'
                  ? `Expired on ${checkinConfig.endDate}`
                  : activeLoyaltyUser.checkedInToday
                  ? 'Checked in today · Come back tomorrow'
                  : `Today's reward: +${
                      checkinConfig.streakEnabled
                        ? checkinConfig.dayRewards[
                            activeLoyaltyUser.consecutiveDays >= 7
                              ? 0
                              : Math.max(0, activeLoyaltyUser.consecutiveDays)
                          ] ?? 0
                        : checkinConfig.dayRewards[0] ?? 0
                    } pts`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubView('checkin')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
              activeLoyaltyUser.checkedInToday
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {activeLoyaltyUser.checkedInToday ? 'View Streak' : 'Check In'}
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 pt-1">
          {activeLoyaltyUser.weeklyCheckins.map((d) => (
            <div
              key={d.dayLabel}
              className={`py-1.5 rounded-lg text-center border ${
                d.completed
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                  : d.isToday
                  ? 'bg-green-50 border-green-500 text-green-800'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <p className="text-[9px] font-bold uppercase">{d.dayLabel}</p>
              <div className="mt-0.5 flex justify-center">
                {d.completed ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-current inline-block my-0.5" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Group 0: Campaigns & Rewards Hub */}
      <div className="rounded-2xl bg-white border border-emerald-200 overflow-hidden divide-y divide-slate-100">
        <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50/80">
          Campaigns &amp; Rewards
        </p>
        {menuRow(
          <Gift className="w-4 h-4" />,
          'My Campaigns',
          `${campaignParticipations.filter((p) => p.userId === campaignUser.id).length} joined`,
          () => setSubView('my_campaigns')
        )}
        {menuRow(
          <Coins className="w-4 h-4" />,
          'My Scores',
          `${campaignUser.availableScore.toLocaleString()} Score`,
          () => setSubView('my_scores')
        )}
        {menuRow(
          <MessageSquare className="w-4 h-4" />,
          'My Comments',
          `${campaignComments.filter((c) => c.userId === campaignUser.id).length} · ${getUserDailyCommentStats().todayRewardedComments}/${getUserDailyCommentStats().dailyLimitN} today`,
          () => setSubView('my_comments')
        )}
        {menuRow(
          <Ticket className="w-4 h-4" />,
          'My Rewards & Coupons',
          `${campaignCoupons.filter((c) => c.userId === campaignUser.id && c.status === 'available').length} available`,
          () => setSubView('campaign_rewards')
        )}
        {menuRow(
          <TrendingUp className="w-4 h-4" />,
          'Earn Scores',
          `Hourly +${campaignScoreRules.hourlyClaim.amount}`,
          () => setSubView('earn_scores')
        )}
        {menuRow(
          <Share2 className="w-4 h-4" />,
          'Invite Friends',
          `+${campaignScoreRules.invitation.amount} Score`,
          () => setSubView('invite_friends')
        )}
      </div>

      {/* Group 1: Loyalty & Rewards */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
        <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50/70">
          Loyalty & Rewards
        </p>
        {menuRow(
          <CalendarCheck className="w-4 h-4" />,
          t(language, 'dailyCheckin'),
          checkinValidity !== 'active'
            ? checkinValidity === 'expired'
              ? 'Expired'
              : 'Paused'
            : activeLoyaltyUser.checkedInToday
            ? 'Checked In'
            : `+${
                checkinConfig.streakEnabled
                  ? checkinConfig.dayRewards[
                      activeLoyaltyUser.consecutiveDays >= 7
                        ? 0
                        : Math.max(0, activeLoyaltyUser.consecutiveDays)
                    ] ?? 0
                  : checkinConfig.dayRewards[0] ?? 0
              } pts today`,
          () => setSubView('checkin')
        )}
        {menuRow(
          <TrendingUp className="w-4 h-4" />,
          'Earn Points',
          `${earningMethods.filter((m) => m.enabled).length} ways`,
          () => setSubView('earn_points')
        )}
        {menuRow(
          <Gift className="w-4 h-4" />,
          'Rewards Marketplace',
          `${approvedRewardsCount} rewards`,
          () => setSubView('rewards')
        )}
        {menuRow(
          <Sparkles className="w-4 h-4" />,
          'My Rewards (Vouchers)',
          `${loyaltyAvailableVouchersCount} available`,
          () => setSubView('my_rewards')
        )}
        {menuRow(
          <Coins className="w-4 h-4" />,
          t(language, 'pointsHistory'),
          `${myPoints.toLocaleString()} pts`,
          () => setSubView('points_history')
        )}
        {menuRow(
          <Crown className="w-4 h-4" />,
          t(language, 'vipMembership'),
          membershipStatus.currentLevel.name,
          () => setSubView('membership')
        )}
        {menuRow(
          <Award className="w-4 h-4" />,
          t(language, 'inviteFriend'),
          referralRule?.enabled ? `+${referralRule.referrerReward ?? 50} pts` : 'Paused',
          () => setSubView('invite')
        )}
        {menuRow(<Ticket className="w-4 h-4" />, t(language, 'myDeals'), String(myVouchersCount), onOpenWallet)}
      </div>

      {/* Group 2: My Activities */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
        <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-400 bg-slate-50">
          {t(language, 'myActivities')}
        </p>
        {menuRow(<MessageSquare className="w-4 h-4" />, t(language, 'myReviews'), String(myReviews.length), () => setSubView('reviews'))}
        {menuRow(<Calendar className="w-4 h-4" />, t(language, 'myBookings'), String(myBookingsCount), onOpenBookings)}
        {menuRow(<Bookmark className="w-4 h-4" />, t(language, 'savedPlaces'), String(savedMerchants.length), () => setSubView('saved'))}
        {menuRow(<History className="w-4 h-4" />, t(language, 'recentlyViewed'), String(recentlyViewedMerchants.length), () => setSubView('recently_viewed'))}
        {menuRow(<UserCheck className="w-4 h-4" />, t(language, 'myPosts'), String(userMeData?.myCommunityPosts.length ?? 0), onOpenCommunity)}
      </div>

      {/* Group 3: Notifications & Settings */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
        <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-400 bg-slate-50">
          {t(language, 'settings')}
        </p>
        {menuRow(
          <Bell className="w-4 h-4" />,
          t(language, 'notifications'),
          String((userMeData?.notifications ?? []).filter((n) => !n.read).length),
          () => setSubView('notifications')
        )}
        {menuRow(<Lock className="w-4 h-4" />, `${t(language, 'settings')} & ${t(language, 'privacySettings')}`, LANGUAGE_LABELS[language], () => setSubView('settings'))}
      </div>
    </div>
  );
};
