export type UserLanguage = 'en' | 'zh' | 'km';
export type UserCity = 'Phnom Penh' | 'Siem Reap' | 'Sihanoukville';
export type UserStatus = 'active' | 'suspended';

export type PointsAccountType = 'platform' | 'vote';
export type PointsTxCategory = 'earned' | 'redeemed' | 'adjusted';
export type PointsTxStatus = 'Completed' | 'Pending' | 'Reversed';

export type AdjustmentReason =
  | 'Customer Service'
  | 'Manual Reward'
  | 'Correction'
  | 'Compensation'
  | 'Other';

export type PlatformPointsSource =
  | 'Daily Check-in'
  | 'Consecutive Check-in'
  | 'Write a Review'
  | 'Upload Photos'
  | 'Complete Booking'
  | 'Referral'
  | 'Campaign Activities'
  | 'Other Platform Reward Activities'
  | 'Points Redemption'
  | 'Admin Adjustment';

export type VotePointsSource =
  | 'Vote Participation'
  | 'Voting Campaign Rewards'
  | 'Vote Campaign Completion'
  | 'Other Vote Activities'
  | 'Vote Redemption'
  | 'Admin Adjustment';

export interface PointsLedgerRecord {
  id: string;
  account: PointsAccountType;
  category: PointsTxCategory;
  source: PlatformPointsSource | VotePointsSource;
  description: string;
  delta: number; // positive for add, negative for deduct
  previousBalance: number;
  balanceAfter: number;
  referenceId: string;
  adminName?: string;
  adjustmentReason?: AdjustmentReason;
  adminNotes?: string;
  date: string; // YYYY-MM-DD HH:mm
  status: PointsTxStatus;
}

export type BookingOrderStatus = 'Completed' | 'Confirmed' | 'Pending' | 'Cancelled';

export interface UserBookingRecord {
  id: string;
  merchantId: string;
  merchantName: string;
  productService: string;
  vertical: string;
  bookingDate: string;
  bookingTime: string;
  createdDate: string;
  guests: number;
  amount: number;
  paymentMethod: string;
  status: BookingOrderStatus;
  notes?: string;
}

export interface UserSavedShopRecord {
  id: string;
  merchantId: string;
  shopName: string;
  category: string;
  location: string;
  dateSaved: string;
  rating: number;
  logoBg: string;
  logoInitials: string;
  logoUrl?: string;
  description: string;
}

export type UserCouponStatus = 'Available' | 'Redeemed' | 'Expired' | 'Revoked';

export interface UserCouponRecord {
  id: string;
  code: string;
  campaignName: string;
  merchantName: string;
  rewardType: string;
  claimDate: string;
  expiryDate: string;
  status: UserCouponStatus;
  redemptionDate?: string;
}

export interface UserCampaignRecord {
  id: string;
  campaignName: string;
  merchantName: string;
  participationDate: string;
  finalRanking: string;
  rankReward: string;
  randomDrawResult: string;
  couponCode: string;
  couponStatus: UserCouponStatus | '—';
}

export type UserActivityType =
  | 'User Registered'
  | 'User Logged In'
  | 'Booking Created'
  | 'Booking Completed'
  | 'Shop Saved'
  | 'Coupon Claimed'
  | 'Coupon Redeemed'
  | 'Platform Points Earned'
  | 'Vote Points Earned'
  | 'Points Redeemed'
  | 'Points Adjusted'
  | 'Account Suspended'
  | 'Account Reactivated';

export interface UserActivityRecord {
  id: string;
  type: UserActivityType;
  description: string;
  date: string;
  meta?: string;
}

export interface UserAdminNote {
  id: string;
  content: string;
  createdBy: string;
  createdDate: string;
}

export interface UserSecurityInfo {
  emailVerified: boolean;
  phoneVerified: boolean;
  lastLogin: string;
  lastLoginDevice: string;
  suspensionReason?: string;
  suspendedAt?: string;
}

export interface EnhancedUserRecord {
  id: string;
  name: string;
  nativeName?: string;
  email: string;
  phone: string;
  city: UserCity;
  district: string;
  language: UserLanguage;
  status: UserStatus;
  joinedAt: string; // YYYY-MM-DD
  lastActive: string; // YYYY-MM-DD HH:mm
  gender?: string;
  dateOfBirth?: string;
  bio?: string;
  avatarBg: string;
  avatarInitials: string;
  membershipTier: 'Standard' | 'Silver' | 'Gold';
  bookings: UserBookingRecord[];
  savedShops: UserSavedShopRecord[];
  platformPointsHistory: PointsLedgerRecord[];
  votePointsHistory: PointsLedgerRecord[];
  coupons: UserCouponRecord[];
  campaigns: UserCampaignRecord[];
  activities: UserActivityRecord[];
  adminNotes: UserAdminNote[];
  security: UserSecurityInfo;
}
