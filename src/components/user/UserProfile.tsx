import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  Bookmark,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Coins,
  Crown,
  Gift,
  Globe,
  History,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Share2,
  Shield,
  Star,
  Ticket,
  Type,
  User as UserIcon,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, LANGUAGE_LABELS, t } from '../../logic/i18n';
import { Language } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

type ProfileSubView =
  | 'overview'
  | 'checkin'
  | 'reviews'
  | 'saved'
  | 'recently_viewed'
  | 'rewards'
  | 'invite'
  | 'membership'
  | 'points_history'
  | 'notifications'
  | 'settings';

export const UserProfile: React.FC<{
  initialSubView?: string;
  onOpenMerchant: (merchantId: string) => void;
  onOpenBookings: () => void;
  onOpenWallet: () => void;
  onOpenCommunity: () => void;
}> = ({ initialSubView = 'overview', onOpenMerchant, onOpenBookings, onOpenWallet, onOpenCommunity }) => {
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
    performDailyCheckin,
    redeemReward,
    markNotificationRead,
    markAllNotificationsRead,
    showToast,
  } = useTopGo();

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

  const [editName, setEditName] = useState(currentUser?.name ?? '');
  const [editEmail, setEditEmail] = useState(currentUser?.email ?? '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone ?? '');
  const [editCity, setEditCity] = useState(currentUser?.city ?? 'Phnom Penh');
  const [savingProfile, setSavingProfile] = useState(false);
  const [checkinStatusMsg, setCheckinStatusMsg] = useState<string | null>(null);
  const [rewardStatusMsg, setRewardStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.name);
      setEditEmail(currentUser.email);
      setEditPhone(currentUser.phone);
      setEditCity(currentUser.city);
    }
  }, [currentUser]);

  const membershipTier = useMemo(() => {
    const id = currentUser?.membershipLevelId ?? 'tier_member';
    return (
      state.membershipLevels.find((m) => m.id === id) ?? state.membershipLevels[0]
    );
  }, [state.membershipLevels, currentUser?.membershipLevelId]);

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
  const myPoints = currentUser?.pointsBalance ?? 0;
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

  if (!userSession) {
    return (
      <div className="px-3.5 pt-4 space-y-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-green-100 text-green-700 mx-auto flex items-center justify-center">
            <UserIcon className="w-6 h-6" />
          </div>
          <h1 className="font-display font-bold text-base text-slate-900">
            Sign in to TopGo User App
          </h1>
          <p className="text-xs text-slate-500">
            Select a verified TopGo account to sync bookings, vouchers, points, and preferences.
          </p>
          <div className="space-y-2 pt-2">
            {userAuthAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => void loginAsUser(acc.id)}
                className="w-full p-3 rounded-xl border border-slate-200 hover:border-green-500 text-left flex items-center justify-between cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{acc.name}</p>
                  <p className="text-[11px] text-slate-500">{acc.city}</p>
                </div>
                <span className="text-xs font-bold text-green-700">Sign In →</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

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

  const handleCheckin = async () => {
    setCheckinStatusMsg(null);
    const res = await performDailyCheckin();
    if (!res.ok) {
      setCheckinStatusMsg(res.error ?? 'Daily check-in unavailable.');
      return;
    }
    setCheckinStatusMsg(
      `Checked in! +${res.awardedPoints} points awarded (Streak: ${res.streak} day${
        res.streak === 1 ? '' : 's'
      }).`
    );
    showToast(`Daily Check-in complete (+${res.awardedPoints} pts)!`);
  };

  const handleRedeemReward = async (rewardId: string) => {
    setRewardStatusMsg(null);
    const res = await redeemReward(rewardId);
    if (!res.ok) {
      setRewardStatusMsg(res.error ?? 'Could not redeem reward.');
      return;
    }
    setRewardStatusMsg('Reward redeemed successfully!');
    showToast('Reward redeemed!');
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
    const cfg = state.dailyCheckinConfig;
    const dates = userMeData?.checkinDates ?? [];
    const today = new Date().toISOString().slice(0, 10);
    const checkedToday = dates.includes(today);
    const isPendingCfg = !cfg.enabled || cfg.configurationStatus !== 'configured' || cfg.baseRewardPoints === null;

    return (
      <div className="px-3.5 pt-3 space-y-3.5">
        {renderBackHeader(t(language, 'dailyCheckin'))}

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display font-bold text-sm text-slate-900">
                {t(language, 'dailyCheckin')}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {isPendingCfg
                  ? 'Pending Platform CMS points & activation policy'
                  : `Earn ${cfg.baseRewardPoints} pts daily`}
              </p>
            </div>
            <StatusLabel status={cfg.enabled ? 'active' : 'pending'} />
          </div>

          {isPendingCfg ? (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Daily Check-in points are currently marked as <strong>Pending Configuration</strong> in Platform CMS. Check-in rewards will activate once administrators finalize the points schedule.
            </div>
          ) : (
            <button
              type="button"
              disabled={checkedToday}
              onClick={() => void handleCheckin()}
              className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-bold cursor-pointer"
            >
              {checkedToday ? 'Already Checked In Today' : `Check In Now (+${cfg.baseRewardPoints} pts)`}
            </button>
          )}

          {checkinStatusMsg && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800">
              {checkinStatusMsg}
            </div>
          )}

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-600">Consecutive Streak Rules</p>
            {cfg.consecutiveRules.map((rule) => (
              <div
                key={rule.day}
                className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50"
              >
                <span className="font-medium text-slate-700">{rule.label}</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {rule.bonusPoints !== null ? `+${rule.bonusPoints} pts` : 'Pending Config'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'rewards') {
    return (
      <div className="px-3.5 pt-3 space-y-3.5">
        {renderBackHeader(t(language, 'rewardsCatalog'))}

        <div className="rounded-2xl bg-slate-900 text-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-300">Available Points</p>
            <p className="font-display font-extrabold text-2xl tabular-nums">{myPoints} pts</p>
          </div>
          <Coins className="w-7 h-7 text-amber-400" />
        </div>

        {rewardStatusMsg && (
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-800">
            {rewardStatusMsg}
          </div>
        )}

        <div className="space-y-2.5">
          {state.rewardsCatalog.map((rew) => {
            const ready =
              rew.status === 'active' &&
              rew.configurationStatus === 'configured' &&
              rew.pointsRequired !== null &&
              rew.stock !== null;
            return (
              <div
                key={rew.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900">{rew.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{rew.description}</p>
                  </div>
                  <StatusLabel status={ready ? 'active' : 'pending'} />
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="font-bold text-slate-800 tabular-nums">
                    {rew.pointsRequired !== null
                      ? `${rew.pointsRequired} pts · Stock: ${rew.stock ?? 0}`
                      : 'Points & Stock Pending Config'}
                  </span>
                  <button
                    type="button"
                    disabled={!ready || (rew.stock ?? 0) <= 0}
                    onClick={() => void handleRedeemReward(rew.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-green-600 disabled:bg-slate-200 disabled:text-slate-500 text-white font-bold cursor-pointer"
                  >
                    {ready ? 'Redeem' : 'Pending Config'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (subView === 'invite') {
    const refCfg = state.referralConfig;
    const refCode = `TOPGO-${currentUser.id.toUpperCase()}`;
    return (
      <div className="px-3.5 pt-3 space-y-3.5">
        {renderBackHeader(t(language, 'inviteFriend'))}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-slate-900">Referral Program</h2>
            <StatusLabel status={refCfg.enabled ? 'active' : 'pending'} />
          </div>
          {!refCfg.enabled || refCfg.configurationStatus !== 'configured' ? (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Referral bonus amounts are currently <strong>Pending Platform Configuration</strong>. Rule: {refCfg.qualificationRule}
            </div>
          ) : (
            <p className="text-xs text-slate-700">
              Earn <strong>{refCfg.referrerPoints} pts</strong> and your friend receives{' '}
              <strong>{refCfg.refereePoints} pts</strong> ({refCfg.qualificationRule}).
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
    return (
      <div className="px-3.5 pt-3 space-y-3.5">
        {renderBackHeader(t(language, 'vipMembership'))}
        <div className="space-y-2.5">
          {state.membershipLevels.map((lvl) => {
            const isCurrent = lvl.id === membershipTier?.id;
            return (
              <div
                key={lvl.id}
                className={`rounded-2xl border p-4 space-y-2 ${
                  isCurrent ? 'border-green-600 bg-green-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-500" />
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      {getLocalizedName(lvl.name, language)}
                    </h3>
                  </div>
                  <StatusLabel status={isCurrent ? 'active' : lvl.status} />
                </div>
                <p className="text-xs text-slate-600">
                  Requirement:{' '}
                  {lvl.minPointsRequired !== null
                    ? `${lvl.minPointsRequired} points`
                    : lvl.upgradeRequirement}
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
    const txs = userMeData?.pointsTransactions ?? [];
    return (
      <div className="px-3.5 pt-3 space-y-3.5">
        {renderBackHeader(t(language, 'pointsHistory'))}
        <div className="rounded-2xl bg-slate-900 text-white p-4">
          <p className="text-xs text-slate-300">Current Balance</p>
          <p className="font-display font-extrabold text-2xl tabular-nums">{myPoints} pts</p>
        </div>
        {txs.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
            No points transactions recorded yet.
          </div>
        ) : (
          <div className="space-y-2">
            {txs.map((tx) => (
              <div
                key={tx.id}
                className="rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{tx.reason}</p>
                  <p className="text-[10px] text-slate-400">{tx.createdAt}</p>
                </div>
                <span
                  className={`font-display font-bold text-sm tabular-nums ${
                    tx.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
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
    <div className="px-3.5 pt-3 space-y-4">
      {/* User Identity Card */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-13 h-13 rounded-2xl bg-green-600 text-white font-display font-extrabold text-lg flex items-center justify-center shrink-0">
              {currentUser.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-base text-slate-900 truncate">
                {currentUser.name}
              </h1>
              <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-green-600" />
                <span>{currentUser.city}</span>
                <span>·</span>
                <span>Joined {currentUser.joinedAt}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubView('membership')}
            className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>
              {membershipTier ? getLocalizedName(membershipTier.name, language) : 'Member'}
            </span>
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-5 gap-1 pt-2 border-t border-slate-100 text-center tabular-nums">
          <button type="button" onClick={() => setSubView('saved')} className="cursor-pointer">
            <p className="font-display font-extrabold text-sm text-slate-900">
              {savedMerchants.length}
            </p>
            <p className="text-[10px] text-slate-500 truncate">{t(language, 'saved')}</p>
          </button>
          <button type="button" onClick={() => setSubView('reviews')} className="cursor-pointer">
            <p className="font-display font-extrabold text-sm text-slate-900">
              {myReviews.length}
            </p>
            <p className="text-[10px] text-slate-500 truncate">{t(language, 'reviews')}</p>
          </button>
          <button type="button" onClick={onOpenBookings} className="cursor-pointer">
            <p className="font-display font-extrabold text-sm text-slate-900">{myBookingsCount}</p>
            <p className="text-[10px] text-slate-500 truncate">{t(language, 'bookings')}</p>
          </button>
          <button type="button" onClick={onOpenWallet} className="cursor-pointer">
            <p className="font-display font-extrabold text-sm text-slate-900">{myVouchersCount}</p>
            <p className="text-[10px] text-slate-500 truncate">Vouchers</p>
          </button>
          <button type="button" onClick={() => setSubView('points_history')} className="cursor-pointer">
            <p className="font-display font-extrabold text-sm text-green-700">{myPoints}</p>
            <p className="text-[10px] text-slate-500 truncate">Points</p>
          </button>
        </div>
      </div>

      {/* Group 1: My Activities */}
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

      {/* Group 2: Wallet & Rewards */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
        <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-400 bg-slate-50">
          {t(language, 'walletRewards')}
        </p>
        {menuRow(<Ticket className="w-4 h-4" />, t(language, 'myDeals'), String(myVouchersCount), onOpenWallet)}
        {menuRow(
          <CalendarCheck className="w-4 h-4" />,
          t(language, 'dailyCheckin'),
          state.dailyCheckinConfig.enabled ? 'Active' : 'Pending Config',
          () => setSubView('checkin')
        )}
        {menuRow(<Gift className="w-4 h-4" />, t(language, 'rewardsCatalog'), `${myPoints} pts`, () => setSubView('rewards'))}
        {menuRow(
          <Award className="w-4 h-4" />,
          t(language, 'inviteFriend'),
          state.referralConfig.enabled ? 'Active' : 'Pending Config',
          () => setSubView('invite')
        )}
        {menuRow(
          <Crown className="w-4 h-4" />,
          t(language, 'vipMembership'),
          membershipTier ? getLocalizedName(membershipTier.name, language) : null,
          () => setSubView('membership')
        )}
        {menuRow(<Coins className="w-4 h-4" />, t(language, 'pointsHistory'), `${myPoints} pts`, () => setSubView('points_history'))}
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
