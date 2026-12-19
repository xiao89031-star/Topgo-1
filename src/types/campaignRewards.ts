export type EcosystemPlatform = 'user' | 'platform' | 'merchant';

export type CampaignStatus =
  | 'draft'
  | 'pending_review'
  | 'active'
  | 'paused'
  | 'ended'
  | 'rejected';

export type RewardType =
  | 'Free Reward'
  | 'Percentage Discount'
  | 'Fixed Voucher'
  | 'Random Draw';

export interface PrizeTier {
  id: string;
  rewardType: RewardType;
  rankFrom: number;
  rankTo: number;
  prizeQuantity: number;
  prizeName: string;
  prizeImage: string;
  discountPercentage?: number;
  isRandomReward: boolean;
  randomWinnersCount?: number;
}

export interface CampaignShopDetails {
  shopName: string;
  contactPhone: string;
  location: string;
  branchNotes?: string;
}

export interface Campaign {
  id: string;
  merchantId: string;
  merchantName: string;
  category: 'Coffee' | 'Dining' | 'SPA & Wellness' | 'Hotel' | 'Shopping' | 'Sports';
  title: string;
  description: string;
  coverImage: string;
  startDate: string;
  endDate: string;
  storeLocation: string;
  shopDetails?: CampaignShopDetails;
  status: CampaignStatus;
  rejectionReason?: string;
  entryScoreCost: number;
  prizeTiers: PrizeTier[];
  createdAt: string;
}

export interface CampaignParticipation {
  id: string;
  campaignId: string;
  userId: string;
  scoreInvested: number;
  joinedAt: string;
  lastBoostedAt: string;
}

export interface CampaignComment {
  id: string;
  campaignId: string;
  userId: string;
  userName: string;
  userInitials: string;
  commentType: 'text' | 'photo';
  content: string;
  photoUrl?: string;
  scoreAwarded: number;
  createdAt: string;
}

export interface CampaignUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  avatarInitials: string;
  availableScore: number;
  lifetimeScoreEarned: number;
  lifetimeScoreUsed: number;
  referralCode: string;
  invitedCount: number;
  status: 'active' | 'suspended';
  joinedAt: string;
}

export type ScoreTransactionType =
  | 'Registration'
  | 'Invitation'
  | 'Text Comment'
  | 'Photo Comment'
  | 'Hourly Claim'
  | 'Campaign Entry'
  | 'Rank Boost'
  | 'Admin Adjustment';

export interface ScoreTransaction {
  id: string;
  userId: string;
  userName: string;
  type: ScoreTransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  campaignId?: string;
  createdAt: string;
}

export interface ReferralInvite {
  id: string;
  referrerUserId: string;
  friendName: string;
  friendContact: string;
  status: 'Joined & Rewarded' | 'Pending';
  scoreAwarded: number;
  invitedAt: string;
}

export type WinnerDeliveryStatus =
  | 'Pending Dispatch'
  | 'Coupon Issued'
  | 'Delivered / Claimed';

export interface CampaignWinner {
  id: string;
  campaignId: string;
  campaignTitle: string;
  merchantId: string;
  userId: string;
  userName: string;
  rank?: number;
  tierId: string;
  prizeName: string;
  rewardType: RewardType;
  selectionMode: 'Rank' | 'Random Draw';
  deliveryStatus: WinnerDeliveryStatus;
  couponId?: string;
  wonAt: string;
}

export interface CampaignCoupon {
  id: string;
  code: string;
  campaignId: string;
  campaignTitle: string;
  merchantId: string;
  merchantName: string;
  storeLocation: string;
  userId: string;
  userName: string;
  prizeName: string;
  rewardType: RewardType;
  discountPercentage?: number;
  prizeImage: string;
  status: 'available' | 'redeemed' | 'expired';
  issuedAt: string;
  expiresAt: string;
  redeemedAt?: string;
  redeemedByStaff?: string;
}

export interface CampaignMerchant {
  id: string;
  name: string;
  category: string;
  location: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
  logoUrl: string;
  status: 'active' | 'pending' | 'rejected' | 'suspended';
  appliedAt: string;
}

export interface MerchantStaffMember {
  id: string;
  merchantId: string;
  name: string;
  email: string;
  role: 'Store Manager' | 'Counter Staff' | 'Campaign Editor';
  branch: string;
  status: 'Active' | 'Inactive';
  addedAt: string;
}

export interface PlatformScoreRuleSettings {
  registration: { enabled: boolean; amount: number };
  invitation: { enabled: boolean; amount: number };
  textComment: { enabled: boolean; amount: number };
  photoComment: { enabled: boolean; amount: number };
  hourlyClaim: { enabled: boolean; amount: number };
}

export interface PlatformCommentSettings {
  commentsEnabled: boolean;
  commentRewardsEnabled: boolean;
  allowMultipleComments: boolean;
  maxCommentsPerUserPerCampaign: number;
  maxRewardedCommentsPerUserPerCampaign: number;
  maxRewardedCommentsPerDay: number;
  allowTextComments: boolean;
  allowPhotoComments: boolean;
}

export interface CooldownCampaignOverride {
  campaignId: string;
  campaignTitle: string;
  cooldownMinutes: number;
  scorePerClaim: number;
  enabled: boolean;
}

export interface PlatformCooldownSettings {
  enabled: boolean;
  defaultCooldownMinutes: number;
  defaultScorePerClaim: number;
  campaignOverrides: CooldownCampaignOverride[];
}

export interface DrawHistoryRecord {
  id: string;
  campaignId: string;
  campaignTitle: string;
  merchantName: string;
  executedAt: string;
  rankedWinnersCount: number;
  randomWinnersCount: number;
  executedBy: string;
  notes: string;
}

export interface PlatformRankingDrawSettings {
  tieBreakerRule: 'Earliest Score Reached' | 'Highest Comment Activity' | 'Earliest Join Time';
  minScoreForRanking: number;
  randomDrawEnabled: boolean;
  minScoreForRandomDraw: number;
  preventDuplicateWinners: boolean;
  autoIssueWinnerCoupons: boolean;
}

export interface PlatformCouponSettings {
  defaultValidityDays: number;
  expiryBehavior: 'Auto-Expire at Midnight' | '24h Grace Period';
  oneTimeRedemptionOnly: boolean;
  codePrefix: string;
  requireStaffPinOrSelection: boolean;
}

export interface PlatformSystemSettings {
  platformName: string;
  requireCampaignApproval: boolean;
  maxActiveCampaignsPerMerchant: number;
  allowMerchantPrizeEditsWhileActive: boolean;
  enableUserNotifications: boolean;
}

export interface CampaignAuditLog {
  id: string;
  actor: string;
  platform: 'Platform CMS' | 'Merchant Console' | 'User App';
  action: string;
  target: string;
  details: string;
  timestamp: string;
}
