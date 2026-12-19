import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CAMPAIGN_COMMENTS,
  INITIAL_CAMPAIGN_MERCHANTS,
  INITIAL_CAMPAIGN_USERS,
  INITIAL_CAMPAIGNS,
  INITIAL_COMMENT_SETTINGS,
  INITIAL_COOLDOWN_SETTINGS,
  INITIAL_COUPON_SETTINGS,
  INITIAL_COUPONS,
  INITIAL_DRAW_HISTORY,
  INITIAL_MERCHANT_STAFF,
  INITIAL_PARTICIPATIONS,
  INITIAL_RANKING_DRAW_SETTINGS,
  INITIAL_REFERRAL_INVITES,
  INITIAL_SCORE_RULES,
  INITIAL_SCORE_TRANSACTIONS,
  INITIAL_SYSTEM_SETTINGS,
  INITIAL_WINNERS,
} from '../data/campaignRewardsSeed';
import {
  Campaign,
  CampaignAuditLog,
  CampaignComment,
  CampaignCoupon,
  CampaignMerchant,
  CampaignParticipation,
  CampaignStatus,
  CampaignUser,
  CampaignWinner,
  DrawHistoryRecord,
  EcosystemPlatform,
  MerchantStaffMember,
  PlatformCommentSettings,
  PlatformCooldownSettings,
  PlatformCouponSettings,
  PlatformRankingDrawSettings,
  PlatformScoreRuleSettings,
  PlatformSystemSettings,
  PrizeTier,
  ReferralInvite,
  ScoreTransaction,
  WinnerDeliveryStatus,
} from '../types/campaignRewards';
import { useTopGo } from './TopGoContext';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  avatarInitials: string;
  city: string;
  scoreInvested: number;
  commentsCount: number;
  joinedAt: string;
  lastBoostedAt: string;
  matchingTier?: PrizeTier;
}

interface CampaignRewardsContextValue {
  activePlatform: EcosystemPlatform;
  setActivePlatform: (p: EcosystemPlatform) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Entities
  merchants: CampaignMerchant[];
  activeMerchantId: string;
  setActiveMerchantId: (id: string) => void;
  activeMerchant: CampaignMerchant;

  users: CampaignUser[];
  currentUserId: string;
  setCurrentUserId: (id: string) => void;
  currentUser: CampaignUser;

  campaigns: Campaign[];
  participations: CampaignParticipation[];
  comments: CampaignComment[];
  scoreTransactions: ScoreTransaction[];
  referralInvites: ReferralInvite[];
  winners: CampaignWinner[];
  coupons: CampaignCoupon[];
  staffMembers: MerchantStaffMember[];
  drawHistory: DrawHistoryRecord[];
  auditLogs: CampaignAuditLog[];

  // Platform Rules
  scoreRules: PlatformScoreRuleSettings;
  commentSettings: PlatformCommentSettings;
  cooldownSettings: PlatformCooldownSettings;
  rankingDrawSettings: PlatformRankingDrawSettings;
  couponSettings: PlatformCouponSettings;
  systemSettings: PlatformSystemSettings;

  // Hourly Cooldown live simulation
  cooldownSecondsLeft: number;
  fastForwardCooldown: () => void;

  // Derived helpers
  getCampaignLeaderboard: (campaignId: string) => LeaderboardEntry[];
  getUserParticipation: (campaignId: string, userId?: string) => CampaignParticipation | undefined;
  getUserDailyCommentStats: (userId?: string) => {
    todayTotalComments: number;
    todayRewardedComments: number;
    dailyLimitN: number;
    remainingRewardedToday: number;
  };
  getUserCampaignCommentStats: (campaignId: string, userId?: string) => {
    totalComments: number;
    rewardedComments: number;
    remainingComments: number;
    remainingRewarded: number;
    dailyLimitN: number;
    todayRewardedComments: number;
  };

  // User App Actions
  joinCampaign: (campaignId: string) => { ok: boolean; message: string };
  boostCampaignRank: (campaignId: string, amount: number) => { ok: boolean; message: string };
  postCampaignComment: (params: {
    campaignId: string;
    commentType: 'text' | 'photo';
    content: string;
    photoUrl?: string;
  }) => { ok: boolean; message: string; scoreAwarded: number };
  claimHourlyScore: (campaignId?: string) => { ok: boolean; message: string; scoreAwarded: number };
  sendReferralInvite: (friendName: string, friendContact: string, simulateInstantJoin: boolean) => {
    ok: boolean;
    message: string;
  };

  // Platform CMS Actions
  approveCampaign: (campaignId: string) => void;
  rejectCampaign: (campaignId: string, reason: string) => void;
  toggleCampaignPause: (campaignId: string) => void;
  approveMerchant: (merchantId: string) => void;
  rejectMerchant: (merchantId: string) => void;
  toggleMerchantStatus: (merchantId: string) => void;
  updateScoreRules: (next: PlatformScoreRuleSettings) => void;
  updateCommentSettings: (next: PlatformCommentSettings) => void;
  updateCooldownSettings: (next: PlatformCooldownSettings) => void;
  updateRankingDrawSettings: (next: PlatformRankingDrawSettings) => void;
  updateCouponSettings: (next: PlatformCouponSettings) => void;
  updateSystemSettings: (next: PlatformSystemSettings) => void;
  adjustUserScore: (userId: string, amount: number, reason: string) => void;
  toggleUserStatus: (userId: string) => void;
  runSimulatedDraw: (campaignId: string) => { ok: boolean; message: string };
  resetPrototypeData: () => void;

  // Merchant Console Actions
  createMerchantCampaign: (
    payload: Omit<Campaign, 'id' | 'merchantId' | 'merchantName' | 'createdAt' | 'status'>,
    submitForReview: boolean
  ) => Campaign;
  updateCampaignPrizeTiers: (campaignId: string, tiers: PrizeTier[]) => void;
  updateCampaignStatusByMerchant: (campaignId: string, status: CampaignStatus) => void;
  updateWinnerDeliveryStatus: (winnerId: string, status: WinnerDeliveryStatus) => void;
  redeemCouponCode: (
    code: string,
    staffName: string
  ) => { ok: boolean; message: string; coupon?: CampaignCoupon };
  addMerchantStaff: (staff: Omit<MerchantStaffMember, 'id' | 'addedAt'>) => void;
  updateMerchantStaffRole: (staffId: string, role: MerchantStaffMember['role']) => void;
  toggleMerchantStaffStatus: (staffId: string) => void;
  updateMerchantProfile: (
    merchantId: string,
    updates: Partial<CampaignMerchant>
  ) => void;
}

const CampaignRewardsContext = createContext<CampaignRewardsContextValue | null>(null);

function nowStamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const CampaignRewardsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const topGo = useTopGo();
  const [activePlatform, setActivePlatform] = useState<EcosystemPlatform>('user');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [merchants, setMerchants] = useState<CampaignMerchant[]>(INITIAL_CAMPAIGN_MERCHANTS);
  const activeMerchantId = topGo.activeMerchantId;
  const setActiveMerchantId = topGo.setActiveMerchantId;

  const [users, setUsers] = useState<CampaignUser[]>(INITIAL_CAMPAIGN_USERS);
  const [currentUserId, setCurrentUserId] = useState<string>('u_dara');

  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);
  const [participations, setParticipations] =
    useState<CampaignParticipation[]>(INITIAL_PARTICIPATIONS);
  const [comments, setComments] = useState<CampaignComment[]>(INITIAL_CAMPAIGN_COMMENTS);
  const [scoreTransactions, setScoreTransactions] = useState<ScoreTransaction[]>(
    INITIAL_SCORE_TRANSACTIONS
  );
  const [referralInvites, setReferralInvites] =
    useState<ReferralInvite[]>(INITIAL_REFERRAL_INVITES);
  const [winners, setWinners] = useState<CampaignWinner[]>(INITIAL_WINNERS);
  const [coupons, setCoupons] = useState<CampaignCoupon[]>(INITIAL_COUPONS);
  const [staffMembers, setStaffMembers] =
    useState<MerchantStaffMember[]>(INITIAL_MERCHANT_STAFF);
  const [drawHistory, setDrawHistory] = useState<DrawHistoryRecord[]>(INITIAL_DRAW_HISTORY);
  const [auditLogs, setAuditLogs] = useState<CampaignAuditLog[]>(INITIAL_AUDIT_LOGS);

  const [scoreRules, setScoreRules] =
    useState<PlatformScoreRuleSettings>(INITIAL_SCORE_RULES);
  const [commentSettings, setCommentSettings] =
    useState<PlatformCommentSettings>(INITIAL_COMMENT_SETTINGS);
  const [cooldownSettings, setCooldownSettings] =
    useState<PlatformCooldownSettings>(INITIAL_COOLDOWN_SETTINGS);
  const [rankingDrawSettings, setRankingDrawSettings] = useState<PlatformRankingDrawSettings>(
    INITIAL_RANKING_DRAW_SETTINGS
  );
  const [couponSettings, setCouponSettings] =
    useState<PlatformCouponSettings>(INITIAL_COUPON_SETTINGS);
  const [systemSettings, setSystemSettings] =
    useState<PlatformSystemSettings>(INITIAL_SYSTEM_SETTINGS);

  // Start cooldown at 18 seconds so reviewer sees live countdown & can test easily
  const [cooldownSecondsLeft, setCooldownSecondsLeft] = useState<number>(18);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCooldownSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const showToast = useCallback(
    (msg: string) => {
      setToastMessage(msg);
      topGo.showToast(msg);
    },
    [topGo]
  );

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const appendAudit = useCallback(
    (
      platform: CampaignAuditLog['platform'],
      actor: string,
      action: string,
      target: string,
      details: string
    ) => {
      setAuditLogs((prev) => [
        {
          id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          actor,
          platform,
          action,
          target,
          details,
          timestamp: nowStamp(),
        },
        ...prev,
      ]);
    },
    []
  );

  const activeMerchant = useMemo(
    () => merchants.find((m) => m.id === activeMerchantId) ?? merchants[0],
    [merchants, activeMerchantId]
  );

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? users[0],
    [users, currentUserId]
  );

  const fastForwardCooldown = useCallback(() => {
    setCooldownSecondsLeft(0);
    showToast('Hourly Score cooldown ready to claim!');
  }, [showToast]);

  const getCampaignLeaderboard = useCallback(
    (campaignId: string): LeaderboardEntry[] => {
      const camp = campaigns.find((c) => c.id === campaignId);
      const list = participations
        .filter((p) => p.campaignId === campaignId)
        .map((p) => {
          const usr = users.find((u) => u.id === p.userId);
          const userCommentsCount = comments.filter(
            (c) => c.campaignId === campaignId && c.userId === p.userId
          ).length;
          return {
            participation: p,
            user: usr,
            commentsCount: userCommentsCount,
          };
        })
        .filter((item) => Boolean(item.user));

      list.sort((a, b) => {
        if (b.participation.scoreInvested !== a.participation.scoreInvested) {
          return b.participation.scoreInvested - a.participation.scoreInvested;
        }
        if (rankingDrawSettings.tieBreakerRule === 'Highest Comment Activity') {
          if (b.commentsCount !== a.commentsCount) return b.commentsCount - a.commentsCount;
        }
        if (rankingDrawSettings.tieBreakerRule === 'Earliest Join Time') {
          return a.participation.joinedAt.localeCompare(b.participation.joinedAt);
        }
        return a.participation.lastBoostedAt.localeCompare(b.participation.lastBoostedAt);
      });

      return list.map((item, index) => {
        const rank = index + 1;
        const matchingTier = camp?.prizeTiers.find(
          (t) => !t.isRandomReward && rank >= t.rankFrom && rank <= t.rankTo
        ) ?? camp?.prizeTiers.find((t) => t.isRandomReward && rank >= t.rankFrom);

        return {
          rank,
          userId: item.user!.id,
          userName: item.user!.name,
          avatarInitials: item.user!.avatarInitials,
          city: item.user!.city,
          scoreInvested: item.participation.scoreInvested,
          commentsCount: item.commentsCount,
          joinedAt: item.participation.joinedAt,
          lastBoostedAt: item.participation.lastBoostedAt,
          matchingTier,
        };
      });
    },
    [campaigns, participations, users, comments, rankingDrawSettings.tieBreakerRule]
  );

  const getUserParticipation = useCallback(
    (campaignId: string, userId?: string) => {
      const uid = userId ?? currentUser.id;
      return participations.find((p) => p.campaignId === campaignId && p.userId === uid);
    },
    [participations, currentUser.id]
  );

  const getUserDailyCommentStats = useCallback(
    (userId?: string) => {
      const uid = userId ?? currentUser.id;
      const todayKey = nowStamp().slice(0, 10);
      const todayComments = comments.filter(
        (c) => c.userId === uid && c.createdAt.slice(0, 10) === todayKey
      );
      const todayTotalComments = todayComments.length;
      const todayRewardedComments = todayComments.filter((c) => c.scoreAwarded > 0).length;
      const dailyLimitN = Math.max(0, commentSettings.maxRewardedCommentsPerDay);
      const remainingRewardedToday = commentSettings.commentRewardsEnabled
        ? Math.max(0, dailyLimitN - todayRewardedComments)
        : 0;
      return {
        todayTotalComments,
        todayRewardedComments,
        dailyLimitN,
        remainingRewardedToday,
      };
    },
    [comments, currentUser.id, commentSettings.maxRewardedCommentsPerDay, commentSettings.commentRewardsEnabled]
  );

  const getUserCampaignCommentStats = useCallback(
    (campaignId: string, userId?: string) => {
      const uid = userId ?? currentUser.id;
      const userComments = comments.filter(
        (c) => c.campaignId === campaignId && c.userId === uid
      );
      const dailyStats = getUserDailyCommentStats(uid);
      const totalComments = userComments.length;
      const rewardedComments = userComments.filter((c) => c.scoreAwarded > 0).length;
      const remainingComments = commentSettings.allowMultipleComments
        ? 99
        : Math.max(0, commentSettings.maxCommentsPerUserPerCampaign - totalComments);
      const remainingRewarded = dailyStats.remainingRewardedToday;
      return {
        totalComments,
        rewardedComments,
        remainingComments,
        remainingRewarded,
        dailyLimitN: dailyStats.dailyLimitN,
        todayRewardedComments: dailyStats.todayRewardedComments,
      };
    },
    [comments, currentUser.id, commentSettings, getUserDailyCommentStats]
  );

  // =========================================================================
  // USER APP ACTIONS
  // =========================================================================

  const joinCampaign = useCallback(
    (campaignId: string) => {
      const camp = campaigns.find((c) => c.id === campaignId);
      if (!camp) return { ok: false, message: 'Campaign not found.' };
      if (camp.status !== 'active') {
        return { ok: false, message: 'This campaign is not currently active.' };
      }
      const existing = participations.find(
        (p) => p.campaignId === campaignId && p.userId === currentUser.id
      );
      if (existing) {
        return { ok: false, message: 'You have already joined this campaign.' };
      }
      if (currentUser.availableScore < camp.entryScoreCost) {
        return {
          ok: false,
          message: `You need ${camp.entryScoreCost} Score to join. Claim Hourly Score or comment to earn more!`,
        };
      }

      const now = nowStamp();
      const nextBal = currentUser.availableScore - camp.entryScoreCost;

      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                availableScore: nextBal,
                lifetimeScoreUsed: u.lifetimeScoreUsed + camp.entryScoreCost,
              }
            : u
        )
      );

      setParticipations((prev) => [
        ...prev,
        {
          id: `part_${Date.now()}`,
          campaignId,
          userId: currentUser.id,
          scoreInvested: camp.entryScoreCost,
          joinedAt: now,
          lastBoostedAt: now,
        },
      ]);

      setScoreTransactions((prev) => [
        {
          id: `stx_${Date.now()}`,
          userId: currentUser.id,
          userName: currentUser.name,
          type: 'Campaign Entry',
          amount: -camp.entryScoreCost,
          balanceAfter: nextBal,
          description: `Joined campaign: ${camp.title}`,
          campaignId,
          createdAt: now,
        },
        ...prev,
      ]);

      appendAudit(
        'User App',
        currentUser.name,
        'Joined Campaign',
        camp.title,
        `Allocated ${camp.entryScoreCost} Score to enter leaderboard.`
      );
      showToast(`Joined "${camp.title}"! Tap Boost Rank to climb higher.`);
      return { ok: true, message: 'Campaign joined!' };
    },
    [campaigns, participations, currentUser, appendAudit, showToast]
  );

  const boostCampaignRank = useCallback(
    (campaignId: string, amount: number) => {
      const camp = campaigns.find((c) => c.id === campaignId);
      if (!camp) return { ok: false, message: 'Campaign not found.' };
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, message: 'Enter a valid Score amount greater than 0.' };
      }
      if (amount > currentUser.availableScore) {
        return {
          ok: false,
          message: `Insufficient Score balance (Available: ${currentUser.availableScore}).`,
        };
      }

      const now = nowStamp();
      const nextBal = currentUser.availableScore - amount;

      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                availableScore: nextBal,
                lifetimeScoreUsed: u.lifetimeScoreUsed + amount,
              }
            : u
        )
      );

      setParticipations((prev) => {
        const exists = prev.some(
          (p) => p.campaignId === campaignId && p.userId === currentUser.id
        );
        if (exists) {
          return prev.map((p) =>
            p.campaignId === campaignId && p.userId === currentUser.id
              ? {
                  ...p,
                  scoreInvested: p.scoreInvested + amount,
                  lastBoostedAt: now,
                }
              : p
          );
        }
        return [
          ...prev,
          {
            id: `part_${Date.now()}`,
            campaignId,
            userId: currentUser.id,
            scoreInvested: amount,
            joinedAt: now,
            lastBoostedAt: now,
          },
        ];
      });

      setScoreTransactions((prev) => [
        {
          id: `stx_${Date.now()}`,
          userId: currentUser.id,
          userName: currentUser.name,
          type: 'Rank Boost',
          amount: -amount,
          balanceAfter: nextBal,
          description: `Boosted rank in ${camp.title}`,
          campaignId,
          createdAt: now,
        },
        ...prev,
      ]);

      appendAudit(
        'User App',
        currentUser.name,
        'Boosted Rank',
        camp.title,
        `Invested +${amount} Score.`
      );
      showToast(`Rank boosted with +${amount} Score!`);
      return { ok: true, message: `Rank boosted with +${amount} Score.` };
    },
    [campaigns, currentUser, appendAudit, showToast]
  );

  const postCampaignComment = useCallback(
    ({
      campaignId,
      commentType,
      content,
      photoUrl,
    }: {
      campaignId: string;
      commentType: 'text' | 'photo';
      content: string;
      photoUrl?: string;
    }) => {
      if (!commentSettings.commentsEnabled) {
        return { ok: false, message: 'Comments are currently disabled by Platform CMS.', scoreAwarded: 0 };
      }
      if (commentType === 'text' && !commentSettings.allowTextComments) {
        return { ok: false, message: 'Text comments are disabled by Platform CMS.', scoreAwarded: 0 };
      }
      if (commentType === 'photo' && !commentSettings.allowPhotoComments) {
        return { ok: false, message: 'Photo comments are disabled by Platform CMS.', scoreAwarded: 0 };
      }
      if (!content.trim()) {
        return { ok: false, message: 'Please write a comment before submitting.', scoreAwarded: 0 };
      }
      if (commentType === 'photo' && !photoUrl) {
        return { ok: false, message: 'Please select a photo for a photo comment.', scoreAwarded: 0 };
      }

      const dailyStats = getUserDailyCommentStats(currentUser.id);
      const campStats = getUserCampaignCommentStats(campaignId, currentUser.id);
      if (!commentSettings.allowMultipleComments && campStats.totalComments >= 1) {
        return {
          ok: false,
          message: 'Only 1 comment per campaign is allowed by Platform CMS.',
          scoreAwarded: 0,
        };
      }

      let scoreAwarded = 0;
      if (commentSettings.commentRewardsEnabled && dailyStats.remainingRewardedToday > 0) {
        if (commentType === 'photo' && scoreRules.photoComment.enabled) {
          scoreAwarded = scoreRules.photoComment.amount;
        } else if (commentType === 'text' && scoreRules.textComment.enabled) {
          scoreAwarded = scoreRules.textComment.amount;
        }
      }

      const camp = campaigns.find((c) => c.id === campaignId);
      const now = nowStamp();

      setComments((prev) => [
        {
          id: `cmt_${Date.now()}`,
          campaignId,
          userId: currentUser.id,
          userName: currentUser.name,
          userInitials: currentUser.avatarInitials,
          commentType,
          content: content.trim(),
          photoUrl: commentType === 'photo' ? photoUrl : undefined,
          scoreAwarded,
          createdAt: now,
        },
        ...prev,
      ]);

      if (scoreAwarded > 0) {
        const nextBal = currentUser.availableScore + scoreAwarded;
        setUsers((prev) =>
          prev.map((u) =>
            u.id === currentUser.id
              ? {
                  ...u,
                  availableScore: nextBal,
                  lifetimeScoreEarned: u.lifetimeScoreEarned + scoreAwarded,
                }
              : u
          )
        );
        setScoreTransactions((prev) => [
          {
            id: `stx_${Date.now()}`,
            userId: currentUser.id,
            userName: currentUser.name,
            type: commentType === 'photo' ? 'Photo Comment' : 'Text Comment',
            amount: scoreAwarded,
            balanceAfter: nextBal,
            description: `Commented on ${camp?.title ?? 'campaign'} (${dailyStats.todayRewardedComments + 1}/${dailyStats.dailyLimitN} daily rewarded)`,
            campaignId,
            createdAt: now,
          },
          ...prev,
        ]);
      }

      appendAudit(
        'User App',
        currentUser.name,
        `Posted ${commentType === 'photo' ? 'Photo' : 'Text'} Comment`,
        camp?.title ?? campaignId,
        scoreAwarded > 0
          ? `Earned +${scoreAwarded} Score (${dailyStats.todayRewardedComments + 1}/${dailyStats.dailyLimitN} today).`
          : `Posted without Score (daily limit ${dailyStats.dailyLimitN}/day reached).`
      );
      showToast(
        scoreAwarded > 0
          ? `Comment posted! +${scoreAwarded} Score earned (${dailyStats.todayRewardedComments + 1}/${dailyStats.dailyLimitN} daily rewarded).`
          : `Comment posted! Daily Score limit (${dailyStats.dailyLimitN}/${dailyStats.dailyLimitN}) already earned today.`
      );
      return {
        ok: true,
        message:
          scoreAwarded > 0
            ? `Comment posted! +${scoreAwarded} Score added.`
            : `Comment posted (daily earning limit ${dailyStats.dailyLimitN}/day reached).`,
        scoreAwarded,
      };
    },
    [
      commentSettings,
      scoreRules,
      getUserDailyCommentStats,
      getUserCampaignCommentStats,
      currentUser,
      campaigns,
      appendAudit,
      showToast,
    ]
  );

  const claimHourlyScore = useCallback(
    (campaignId?: string) => {
      if (!cooldownSettings.enabled || !scoreRules.hourlyClaim.enabled) {
        return {
          ok: false,
          message: 'Hourly Score Claim is currently paused in Platform CMS.',
          scoreAwarded: 0,
        };
      }
      if (cooldownSecondsLeft > 0) {
        return {
          ok: false,
          message: `Cooldown active. Wait ${cooldownSecondsLeft}s or use Demo Skip.`,
          scoreAwarded: 0,
        };
      }

      const override = campaignId
        ? cooldownSettings.campaignOverrides.find(
            (o) => o.campaignId === campaignId && o.enabled
          )
        : undefined;

      const reward = override ? override.scorePerClaim : scoreRules.hourlyClaim.amount;
      const nextDurationMins = override
        ? override.cooldownMinutes
        : cooldownSettings.defaultCooldownMinutes;
      const nextBal = currentUser.availableScore + reward;
      const now = nowStamp();

      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                availableScore: nextBal,
                lifetimeScoreEarned: u.lifetimeScoreEarned + reward,
              }
            : u
        )
      );

      setScoreTransactions((prev) => [
        {
          id: `stx_${Date.now()}`,
          userId: currentUser.id,
          userName: currentUser.name,
          type: 'Hourly Claim',
          amount: reward,
          balanceAfter: nextBal,
          description: override
            ? `Hourly Score claim (${override.campaignTitle} boost)`
            : 'Hourly Score drop claimed',
          campaignId: override?.campaignId,
          createdAt: now,
        },
        ...prev,
      ]);

      setCooldownSecondsLeft(Math.max(1, nextDurationMins) * 60);
      appendAudit(
        'User App',
        currentUser.name,
        'Claimed Hourly Score',
        override?.campaignTitle ?? 'Global Cooldown',
        `Claimed +${reward} Score.`
      );
      showToast(`+${reward} Score claimed! Added to your Score Wallet.`);
      return { ok: true, message: `Claimed +${reward} Score!`, scoreAwarded: reward };
    },
    [
      cooldownSettings,
      scoreRules.hourlyClaim,
      cooldownSecondsLeft,
      currentUser,
      appendAudit,
      showToast,
    ]
  );

  const sendReferralInvite = useCallback(
    (friendName: string, friendContact: string, simulateInstantJoin: boolean) => {
      if (!friendName.trim() || !friendContact.trim()) {
        return { ok: false, message: 'Enter both friend name and contact.' };
      }

      const award =
        simulateInstantJoin && scoreRules.invitation.enabled
          ? scoreRules.invitation.amount
          : 0;
      const now = nowStamp();

      setReferralInvites((prev) => [
        {
          id: `ref_${Date.now()}`,
          referrerUserId: currentUser.id,
          friendName: friendName.trim(),
          friendContact: friendContact.trim(),
          status: simulateInstantJoin ? 'Joined & Rewarded' : 'Pending',
          scoreAwarded: award,
          invitedAt: now.slice(0, 10),
        },
        ...prev,
      ]);

      if (simulateInstantJoin && award > 0) {
        const nextBal = currentUser.availableScore + award;
        setUsers((prev) =>
          prev.map((u) =>
            u.id === currentUser.id
              ? {
                  ...u,
                  availableScore: nextBal,
                  lifetimeScoreEarned: u.lifetimeScoreEarned + award,
                  invitedCount: u.invitedCount + 1,
                }
              : u
          )
        );
        setScoreTransactions((prev) => [
          {
            id: `stx_${Date.now()}`,
            userId: currentUser.id,
            userName: currentUser.name,
            type: 'Invitation',
            amount: award,
            balanceAfter: nextBal,
            description: `Friend ${friendName.trim()} joined via referral code`,
            createdAt: now,
          },
          ...prev,
        ]);
      }

      appendAudit(
        'User App',
        currentUser.name,
        simulateInstantJoin ? 'Referral Rewarded' : 'Sent Referral Invite',
        friendName.trim(),
        award > 0 ? `Credited +${award} Score.` : 'Invitation pending friend signup.'
      );
      showToast(
        award > 0
          ? `${friendName.trim()} joined! +${award} Score credited.`
          : `Invitation sent to ${friendName.trim()}.`
      );
      return { ok: true, message: 'Invite recorded.' };
    },
    [scoreRules.invitation, currentUser, appendAudit, showToast]
  );

  // =========================================================================
  // PLATFORM CMS ACTIONS
  // =========================================================================

  const approveCampaign = useCallback(
    (campaignId: string) => {
      const target = campaigns.find((c) => c.id === campaignId);
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId ? { ...c, status: 'active', rejectionReason: undefined } : c
        )
      );
      if (target) {
        appendAudit(
          'Platform CMS',
          'Platform Admin',
          'Approved Campaign',
          target.title,
          `Approved ${target.prizeTiers.length} prize tier(s); campaign is now live in User App.`
        );
        showToast(`Approved "${target.title}". Now live in User App!`);
      }
    },
    [campaigns, appendAudit, showToast]
  );

  const rejectCampaign = useCallback(
    (campaignId: string, reason: string) => {
      const target = campaigns.find((c) => c.id === campaignId);
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId
            ? { ...c, status: 'rejected', rejectionReason: reason || 'Policy review failed' }
            : c
        )
      );
      if (target) {
        appendAudit(
          'Platform CMS',
          'Platform Admin',
          'Rejected Campaign',
          target.title,
          reason || 'Policy review failed'
        );
        showToast(`Rejected "${target.title}".`);
      }
    },
    [campaigns, appendAudit, showToast]
  );

  const toggleCampaignPause = useCallback(
    (campaignId: string) => {
      const target = campaigns.find((c) => c.id === campaignId);
      if (!target) return;
      const nextStatus: CampaignStatus = target.status === 'paused' ? 'active' : 'paused';
      setCampaigns((prev) =>
        prev.map((c) => (c.id === campaignId ? { ...c, status: nextStatus } : c))
      );
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        nextStatus === 'paused' ? 'Paused Campaign' : 'Resumed Campaign',
        target.title,
        `Status set to ${nextStatus}.`
      );
      showToast(`Campaign "${target.title}" is now ${nextStatus}.`);
    },
    [campaigns, appendAudit, showToast]
  );

  const approveMerchant = useCallback(
    (merchantId: string) => {
      const m = merchants.find((item) => item.id === merchantId);
      setMerchants((prev) =>
        prev.map((item) => (item.id === merchantId ? { ...item, status: 'active' } : item))
      );
      if (m) {
        appendAudit('Platform CMS', 'Platform Admin', 'Approved Merchant', m.name, 'Merchant activated.');
        showToast(`Merchant "${m.name}" approved.`);
      }
    },
    [merchants, appendAudit, showToast]
  );

  const rejectMerchant = useCallback(
    (merchantId: string) => {
      const m = merchants.find((item) => item.id === merchantId);
      setMerchants((prev) =>
        prev.map((item) => (item.id === merchantId ? { ...item, status: 'rejected' } : item))
      );
      if (m) {
        appendAudit('Platform CMS', 'Platform Admin', 'Rejected Merchant', m.name, 'Application declined.');
        showToast(`Merchant "${m.name}" rejected.`);
      }
    },
    [merchants, appendAudit, showToast]
  );

  const toggleMerchantStatus = useCallback(
    (merchantId: string) => {
      const m = merchants.find((item) => item.id === merchantId);
      if (!m) return;
      const next = m.status === 'active' ? 'suspended' : 'active';
      setMerchants((prev) =>
        prev.map((item) => (item.id === merchantId ? { ...item, status: next } : item))
      );
      appendAudit('Platform CMS', 'Platform Admin', 'Updated Merchant Status', m.name, `Set to ${next}.`);
      showToast(`${m.name} status set to ${next}.`);
    },
    [merchants, appendAudit, showToast]
  );

  const updateScoreRules = useCallback(
    (next: PlatformScoreRuleSettings) => {
      setScoreRules(next);
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Updated Score Management Rules',
        'Global Score Rules',
        `Reg:${next.registration.amount}, Inv:${next.invitation.amount}, Text:${next.textComment.amount}, Photo:${next.photoComment.amount}, Hourly:${next.hourlyClaim.amount}`
      );
      showToast('Score rules saved and synced to User App.');
    },
    [appendAudit, showToast]
  );

  const updateCommentSettings = useCallback(
    (next: PlatformCommentSettings) => {
      setCommentSettings(next);
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Updated Comment Settings',
        'Global Comment Policy',
        `Max comments: ${next.maxCommentsPerUserPerCampaign}, Max rewarded: ${next.maxRewardedCommentsPerUserPerCampaign}`
      );
      showToast('Comment settings saved.');
    },
    [appendAudit, showToast]
  );

  const updateCooldownSettings = useCallback(
    (next: PlatformCooldownSettings) => {
      setCooldownSettings(next);
      setScoreRules((prev) => ({
        ...prev,
        hourlyClaim: { enabled: next.enabled, amount: next.defaultScorePerClaim },
      }));
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Updated Cooldown Settings',
        'Hourly Claim Cooldown',
        `Duration: ${next.defaultCooldownMinutes}m, Score/claim: ${next.defaultScorePerClaim}`
      );
      showToast('Cooldown settings saved and synced.');
    },
    [appendAudit, showToast]
  );

  const updateRankingDrawSettings = useCallback(
    (next: PlatformRankingDrawSettings) => {
      setRankingDrawSettings(next);
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Updated Ranking & Draw Rules',
        'Draw Policy',
        `Tie-breaker: ${next.tieBreakerRule}, Duplicate prevention: ${next.preventDuplicateWinners ? 'ON' : 'OFF'}`
      );
      showToast('Ranking & draw rules saved.');
    },
    [appendAudit, showToast]
  );

  const updateCouponSettings = useCallback(
    (next: PlatformCouponSettings) => {
      setCouponSettings(next);
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Updated Coupon Settings',
        'Global Coupon Policy',
        `Validity: ${next.defaultValidityDays} days, One-time only: ${next.oneTimeRedemptionOnly ? 'Yes' : 'No'}`
      );
      showToast('Coupon settings saved.');
    },
    [appendAudit, showToast]
  );

  const updateSystemSettings = useCallback(
    (next: PlatformSystemSettings) => {
      setSystemSettings(next);
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Updated System Settings',
        next.platformName,
        `Campaign approval required: ${next.requireCampaignApproval ? 'Yes' : 'No'}`
      );
      showToast('System settings saved.');
    },
    [appendAudit, showToast]
  );

  const adjustUserScore = useCallback(
    (userId: string, amount: number, reason: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target || !Number.isFinite(amount) || amount === 0) return;
      const nextBal = Math.max(0, target.availableScore + amount);
      const now = nowStamp();
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                availableScore: nextBal,
                lifetimeScoreEarned:
                  amount > 0 ? u.lifetimeScoreEarned + amount : u.lifetimeScoreEarned,
              }
            : u
        )
      );
      setScoreTransactions((prev) => [
        {
          id: `stx_${Date.now()}`,
          userId,
          userName: target.name,
          type: 'Admin Adjustment',
          amount,
          balanceAfter: nextBal,
          description: reason || 'Platform Admin manual adjustment',
          createdAt: now,
        },
        ...prev,
      ]);
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Adjusted User Score',
        target.name,
        `${amount > 0 ? '+' : ''}${amount} Score (${reason || 'Manual adjustment'}).`
      );
      showToast(`Adjusted ${target.name}'s Score by ${amount > 0 ? `+${amount}` : amount}.`);
    },
    [users, appendAudit, showToast]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target) return;
      const nextStatus = target.status === 'active' ? 'suspended' : 'active';
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
      );
      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Updated User Status',
        target.name,
        `Status set to ${nextStatus}.`
      );
      showToast(`${target.name} is now ${nextStatus}.`);
    },
    [users, appendAudit, showToast]
  );

  const runSimulatedDraw = useCallback(
    (campaignId: string) => {
      const camp = campaigns.find((c) => c.id === campaignId);
      if (!camp) return { ok: false, message: 'Campaign not found.' };

      const leaderboard = getCampaignLeaderboard(campaignId).filter(
        (entry) => entry.scoreInvested >= rankingDrawSettings.minScoreForRanking
      );
      if (leaderboard.length === 0) {
        return { ok: false, message: 'No eligible participants meet the minimum score.' };
      }

      const existingWinnerUserIds = new Set(
        rankingDrawSettings.preventDuplicateWinners
          ? winners.filter((w) => w.campaignId === campaignId).map((w) => w.userId)
          : []
      );

      const newWinners: CampaignWinner[] = [];
      const newCoupons: CampaignCoupon[] = [];
      const now = nowStamp();
      const expiry = addDays(couponSettings.defaultValidityDays);

      // 1. Ranked tiers
      for (const tier of camp.prizeTiers.filter((t) => !t.isRandomReward)) {
        const eligibleForTier = leaderboard.filter(
          (entry) =>
            entry.rank >= tier.rankFrom &&
            entry.rank <= tier.rankTo &&
            !existingWinnerUserIds.has(entry.userId)
        );
        for (const winnerEntry of eligibleForTier.slice(0, tier.prizeQuantity)) {
          existingWinnerUserIds.add(winnerEntry.userId);
          const couponId = rankingDrawSettings.autoIssueWinnerCoupons
            ? `cpn_${Date.now()}_${winnerEntry.userId}`
            : undefined;
          const code = `${couponSettings.codePrefix}-${camp.merchantName
            .replace(/[^A-Za-z]/g, '')
            .slice(0, 3)
            .toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

          if (couponId) {
            newCoupons.push({
              id: couponId,
              code,
              campaignId: camp.id,
              campaignTitle: camp.title,
              merchantId: camp.merchantId,
              merchantName: camp.merchantName,
              storeLocation: camp.storeLocation,
              userId: winnerEntry.userId,
              userName: winnerEntry.userName,
              prizeName: tier.prizeName,
              rewardType: tier.rewardType,
              discountPercentage: tier.discountPercentage,
              prizeImage: tier.prizeImage,
              status: 'available',
              issuedAt: now.slice(0, 10),
              expiresAt: expiry,
            });
          }

          newWinners.push({
            id: `win_${Date.now()}_${winnerEntry.userId}_${tier.id}`,
            campaignId: camp.id,
            campaignTitle: camp.title,
            merchantId: camp.merchantId,
            userId: winnerEntry.userId,
            userName: winnerEntry.userName,
            rank: winnerEntry.rank,
            tierId: tier.id,
            prizeName: tier.prizeName,
            rewardType: tier.rewardType,
            selectionMode: 'Rank',
            deliveryStatus: couponId ? 'Coupon Issued' : 'Pending Dispatch',
            couponId,
            wonAt: now,
          });
        }
      }

      // 2. Random Draw tiers
      let randomWinnersCount = 0;
      if (rankingDrawSettings.randomDrawEnabled) {
        for (const tier of camp.prizeTiers.filter((t) => t.isRandomReward)) {
          const drawQty = tier.randomWinnersCount ?? tier.prizeQuantity;
          const pool = leaderboard.filter(
            (entry) =>
              entry.scoreInvested >= rankingDrawSettings.minScoreForRandomDraw &&
              !existingWinnerUserIds.has(entry.userId)
          );
          for (const lucky of pool.slice(0, drawQty)) {
            existingWinnerUserIds.add(lucky.userId);
            randomWinnersCount += 1;
            const couponId = rankingDrawSettings.autoIssueWinnerCoupons
              ? `cpn_${Date.now()}_rnd_${lucky.userId}`
              : undefined;
            const code = `${couponSettings.codePrefix}-${camp.merchantName
              .replace(/[^A-Za-z]/g, '')
              .slice(0, 3)
              .toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

            if (couponId) {
              newCoupons.push({
                id: couponId,
                code,
                campaignId: camp.id,
                campaignTitle: camp.title,
                merchantId: camp.merchantId,
                merchantName: camp.merchantName,
                storeLocation: camp.storeLocation,
                userId: lucky.userId,
                userName: lucky.userName,
                prizeName: tier.prizeName,
                rewardType: tier.rewardType,
                discountPercentage: tier.discountPercentage,
                prizeImage: tier.prizeImage,
                status: 'available',
                issuedAt: now.slice(0, 10),
                expiresAt: expiry,
              });
            }

            newWinners.push({
              id: `win_${Date.now()}_rnd_${lucky.userId}`,
              campaignId: camp.id,
              campaignTitle: camp.title,
              merchantId: camp.merchantId,
              userId: lucky.userId,
              userName: lucky.userName,
              rank: lucky.rank,
              tierId: tier.id,
              prizeName: tier.prizeName,
              rewardType: tier.rewardType,
              selectionMode: 'Random Draw',
              deliveryStatus: couponId ? 'Coupon Issued' : 'Pending Dispatch',
              couponId,
              wonAt: now,
            });
          }
        }
      }

      if (newWinners.length === 0) {
        return {
          ok: false,
          message: 'All eligible participants already received prizes (duplicate winner prevention).',
        };
      }

      setWinners((prev) => [...newWinners, ...prev]);
      if (newCoupons.length > 0) {
        setCoupons((prev) => [...newCoupons, ...prev]);
      }

      const rankedCount = newWinners.length - randomWinnersCount;
      setDrawHistory((prev) => [
        {
          id: `drw_${Date.now()}`,
          campaignId: camp.id,
          campaignTitle: camp.title,
          merchantName: camp.merchantName,
          executedAt: now,
          rankedWinnersCount: rankedCount,
          randomWinnersCount,
          executedBy: 'Platform Admin',
          notes: `Issued ${newCoupons.length} coupon(s) · Duplicate prevention ${
            rankingDrawSettings.preventDuplicateWinners ? 'enabled' : 'disabled'
          }.`,
        },
        ...prev,
      ]);

      appendAudit(
        'Platform CMS',
        'Platform Admin',
        'Executed Ranking & Draw',
        camp.title,
        `Selected ${rankedCount} ranked + ${randomWinnersCount} random winners.`
      );
      showToast(`Draw completed for "${camp.title}": ${newWinners.length} winner(s) awarded!`);
      return { ok: true, message: `Awarded ${newWinners.length} winners.` };
    },
    [
      campaigns,
      getCampaignLeaderboard,
      rankingDrawSettings,
      winners,
      couponSettings,
      appendAudit,
      showToast,
    ]
  );

  const resetPrototypeData = useCallback(() => {
    setMerchants(INITIAL_CAMPAIGN_MERCHANTS);
    setUsers(INITIAL_CAMPAIGN_USERS);
    setCampaigns(INITIAL_CAMPAIGNS);
    setParticipations(INITIAL_PARTICIPATIONS);
    setComments(INITIAL_CAMPAIGN_COMMENTS);
    setScoreTransactions(INITIAL_SCORE_TRANSACTIONS);
    setReferralInvites(INITIAL_REFERRAL_INVITES);
    setWinners(INITIAL_WINNERS);
    setCoupons(INITIAL_COUPONS);
    setStaffMembers(INITIAL_MERCHANT_STAFF);
    setDrawHistory(INITIAL_DRAW_HISTORY);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setScoreRules(INITIAL_SCORE_RULES);
    setCommentSettings(INITIAL_COMMENT_SETTINGS);
    setCooldownSettings(INITIAL_COOLDOWN_SETTINGS);
    setRankingDrawSettings(INITIAL_RANKING_DRAW_SETTINGS);
    setCouponSettings(INITIAL_COUPON_SETTINGS);
    setSystemSettings(INITIAL_SYSTEM_SETTINGS);
    setCooldownSecondsLeft(18);
    showToast('Prototype mock data reset to initial state.');
  }, [showToast]);

  // =========================================================================
  // MERCHANT CONSOLE ACTIONS
  // =========================================================================

  const createMerchantCampaign = useCallback(
    (
      payload: Omit<Campaign, 'id' | 'merchantId' | 'merchantName' | 'createdAt' | 'status'>,
      submitForReview: boolean
    ): Campaign => {
      if (activeMerchant.status !== 'active') {
        showToast('Only Platform Admin-approved merchants can create campaigns.');
        throw new Error('Only Platform Admin-approved merchants can create campaigns.');
      }
      // Confirmed Business Rule: All submitted campaigns require Platform Admin review before going live
      const nextStatus: CampaignStatus = submitForReview ? 'pending_review' : 'draft';

      const created: Campaign = {
        ...payload,
        id: `camp_${Date.now()}`,
        merchantId: activeMerchant.id,
        merchantName: payload.shopDetails?.shopName || activeMerchant.name,
        status: nextStatus,
        createdAt: nowStamp().slice(0, 10),
      };

      setCampaigns((prev) => [created, ...prev]);
      appendAudit(
        'Merchant Console',
        activeMerchant.name,
        submitForReview ? 'Submitted Campaign for Review' : 'Saved Campaign Draft',
        created.title,
        `Configured ${created.prizeTiers.length} reward tier(s) across Rank Rewards & Random Draw.`
      );
      showToast(
        nextStatus === 'pending_review'
          ? `Campaign "${created.title}" submitted for Platform CMS approval.`
          : `Draft "${created.title}" saved.`
      );
      return created;
    },
    [activeMerchant, appendAudit, showToast]
  );

  const updateCampaignPrizeTiers = useCallback(
    (campaignId: string, tiers: PrizeTier[]) => {
      const camp = campaigns.find((c) => c.id === campaignId);
      setCampaigns((prev) =>
        prev.map((c) => (c.id === campaignId ? { ...c, prizeTiers: tiers } : c))
      );
      if (camp) {
        appendAudit(
          'Merchant Console',
          activeMerchant.name,
          'Updated Prize Tiers',
          camp.title,
          `Updated configuration to ${tiers.length} tier(s).`
        );
        showToast(`Saved ${tiers.length} prize tier(s) for "${camp.title}".`);
      }
    },
    [campaigns, activeMerchant.name, appendAudit, showToast]
  );

  const updateCampaignStatusByMerchant = useCallback(
    (campaignId: string, status: CampaignStatus) => {
      const camp = campaigns.find((c) => c.id === campaignId);
      setCampaigns((prev) =>
        prev.map((c) => (c.id === campaignId ? { ...c, status } : c))
      );
      if (camp) {
        appendAudit(
          'Merchant Console',
          activeMerchant.name,
          'Updated Campaign Status',
          camp.title,
          `Changed status to ${status}.`
        );
        showToast(`Campaign "${camp.title}" updated to ${status.replace('_', ' ')}.`);
      }
    },
    [campaigns, activeMerchant.name, appendAudit, showToast]
  );

  const updateWinnerDeliveryStatus = useCallback(
    (winnerId: string, deliveryStatus: WinnerDeliveryStatus) => {
      const target = winners.find((w) => w.id === winnerId);
      setWinners((prev) =>
        prev.map((w) => (w.id === winnerId ? { ...w, deliveryStatus } : w))
      );
      if (target) {
        appendAudit(
          'Merchant Console',
          activeMerchant.name,
          'Updated Winner Delivery',
          target.userName,
          `${target.prizeName} -> ${deliveryStatus}`
        );
        showToast(`Winner delivery marked "${deliveryStatus}".`);
      }
    },
    [winners, activeMerchant.name, appendAudit, showToast]
  );

  const redeemCouponCode = useCallback(
    (code: string, staffName: string) => {
      const clean = code.trim().toUpperCase();
      if (!clean) return { ok: false, message: 'Enter a coupon code to verify.' };

      const match = coupons.find((c) => c.code.toUpperCase() === clean);
      if (!match) return { ok: false, message: `Coupon code "${clean}" not found.` };
      if (match.status === 'expired') {
        return { ok: false, message: `Coupon ${clean} expired on ${match.expiresAt}.` };
      }
      if (match.status === 'redeemed' && couponSettings.oneTimeRedemptionOnly) {
        return {
          ok: false,
          message: `Coupon ${clean} was already redeemed (${match.redeemedAt ?? 'once'}) under One-Time Redemption rules.`,
        };
      }

      const now = nowStamp();
      const updated: CampaignCoupon = {
        ...match,
        status: 'redeemed',
        redeemedAt: now,
        redeemedByStaff: staffName || activeMerchant.name,
      };
      setCoupons((prev) => prev.map((c) => (c.id === match.id ? updated : c)));

      setWinners((prev) =>
        prev.map((w) =>
          w.couponId === match.id ? { ...w, deliveryStatus: 'Delivered / Claimed' } : w
        )
      );

      appendAudit(
        'Merchant Console',
        staffName || activeMerchant.name,
        'Redeemed Coupon',
        match.code,
        `${match.prizeName} for ${match.userName}`
      );
      showToast(`Coupon ${match.code} redeemed successfully!`);
      return { ok: true, message: `Coupon ${match.code} redeemed!`, coupon: updated };
    },
    [coupons, couponSettings.oneTimeRedemptionOnly, activeMerchant.name, appendAudit, showToast]
  );

  const addMerchantStaff = useCallback(
    (staff: Omit<MerchantStaffMember, 'id' | 'addedAt'>) => {
      const created: MerchantStaffMember = {
        ...staff,
        id: `stf_${Date.now()}`,
        addedAt: nowStamp().slice(0, 10),
      };
      setStaffMembers((prev) => [created, ...prev]);
      appendAudit(
        'Merchant Console',
        activeMerchant.name,
        'Added Staff Member',
        created.name,
        `${created.role} (${created.branch})`
      );
      showToast(`Added ${created.name} as ${created.role}.`);
    },
    [activeMerchant.name, appendAudit, showToast]
  );

  const updateMerchantStaffRole = useCallback(
    (staffId: string, role: MerchantStaffMember['role']) => {
      setStaffMembers((prev) =>
        prev.map((s) => (s.id === staffId ? { ...s, role } : s))
      );
      showToast(`Updated staff role to ${role}.`);
    },
    [showToast]
  );

  const toggleMerchantStaffStatus = useCallback(
    (staffId: string) => {
      setStaffMembers((prev) =>
        prev.map((s) =>
          s.id === staffId
            ? { ...s, status: s.status === 'Active' ? 'Inactive' : 'Active' }
            : s
        )
      );
      showToast('Staff access status updated.');
    },
    [showToast]
  );

  const updateMerchantProfile = useCallback(
    (merchantId: string, updates: Partial<CampaignMerchant>) => {
      setMerchants((prev) =>
        prev.map((m) => (m.id === merchantId ? { ...m, ...updates } : m))
      );
      appendAudit(
        'Merchant Console',
        activeMerchant.name,
        'Updated Store Settings',
        updates.name ?? activeMerchant.name,
        'Store profile and contact details updated.'
      );
      showToast('Store settings saved.');
    },
    [activeMerchant.name, appendAudit, showToast]
  );

  const value: CampaignRewardsContextValue = {
    activePlatform,
    setActivePlatform,
    toastMessage,
    showToast,
    merchants,
    activeMerchantId,
    setActiveMerchantId,
    activeMerchant,
    users,
    currentUserId,
    setCurrentUserId,
    currentUser,
    campaigns,
    participations,
    comments,
    scoreTransactions,
    referralInvites,
    winners,
    coupons,
    staffMembers,
    drawHistory,
    auditLogs,
    scoreRules,
    commentSettings,
    cooldownSettings,
    rankingDrawSettings,
    couponSettings,
    systemSettings,
    cooldownSecondsLeft,
    fastForwardCooldown,
    getCampaignLeaderboard,
    getUserParticipation,
    getUserDailyCommentStats,
    getUserCampaignCommentStats,
    joinCampaign,
    boostCampaignRank,
    postCampaignComment,
    claimHourlyScore,
    sendReferralInvite,
    approveCampaign,
    rejectCampaign,
    toggleCampaignPause,
    approveMerchant,
    rejectMerchant,
    toggleMerchantStatus,
    updateScoreRules,
    updateCommentSettings,
    updateCooldownSettings,
    updateRankingDrawSettings,
    updateCouponSettings,
    updateSystemSettings,
    adjustUserScore,
    toggleUserStatus,
    runSimulatedDraw,
    resetPrototypeData,
    createMerchantCampaign,
    updateCampaignPrizeTiers,
    updateCampaignStatusByMerchant,
    updateWinnerDeliveryStatus,
    redeemCouponCode,
    addMerchantStaff,
    updateMerchantStaffRole,
    toggleMerchantStaffStatus,
    updateMerchantProfile,
  };

  return (
    <CampaignRewardsContext.Provider value={value}>
      {children}
    </CampaignRewardsContext.Provider>
  );
};

export function useCampaignRewards(): CampaignRewardsContextValue {
  const ctx = useContext(CampaignRewardsContext);
  if (!ctx) {
    throw new Error('useCampaignRewards must be used within CampaignRewardsProvider');
  }
  return ctx;
}
