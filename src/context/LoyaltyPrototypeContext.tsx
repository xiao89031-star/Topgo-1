import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { IMG } from '../data/seed';
import { useTopGo } from './TopGoContext';

// ============================================================================
// Types
// ============================================================================

export type LoyaltyEarningMethodKey =
  | 'daily_checkin'
  | 'consecutive_checkin'
  | 'write_review'
  | 'upload_photos'
  | 'complete_booking'
  | 'referral'
  | 'campaign';

export type LoyaltyTransactionType =
  | 'Check-in'
  | 'Consecutive Check-in'
  | 'Review'
  | 'Photo Upload'
  | 'Booking'
  | 'Referral'
  | 'Campaign'
  | 'Reward Redemption'
  | 'Admin Adjustment';

export type LoyaltyRewardStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Inactive';

export type LoyaltyVoucherStatus = 'Available' | 'Redeemed' | 'Expired';

export type LoyaltySettlementStatus = 'Pending' | 'Completed';

export interface LoyaltyPointsSettings {
  enabled: boolean;
  pointsName: string;
  pointsExpiration: 'No Expiration';
  automaticExpiration: 'Disabled';
  dailyEarningLimit: number;
  maxPointsPerUser: number;
}

export interface LoyaltyEarningMethod {
  id: string;
  methodKey: LoyaltyEarningMethodKey;
  label: string;
  enabled: boolean;
  pointsAmount: number;
  pointsDisplayLabel: string;
  triggerConditions: string;
  dailyLimit: number;
  monthlyLimit: number;
  description: string;
  startDate: string;
  endDate: string;
  // Method-specific configurations
  oneCheckinPerDay?: boolean;
  consecutiveDaysRequired?: number;
  resetRule?: string;
  approvalRequirement?: string;
  bookingCalculationMode?: 'fixed' | 'percentage';
  bookingPercentageRate?: number;
  qualifyingBookingStatus?: 'Confirmed' | 'Completed';
  referrerReward?: number;
  newUserReward?: number;
  qualifyingActivityBonus?: number;
  qualifyingActivityRule?: string;
  campaignName?: string;
  eligibilityConditions?: string;
}

export interface LoyaltyMembershipLevel {
  id: string;
  name: string;
  icon: 'Award' | 'Star' | 'Crown' | 'Gem';
  pointsThreshold: number;
  benefits: string[];
  displayOrder: number;
  status: 'Active' | 'Inactive';
}

export interface LoyaltyUserProfile {
  userId: string;
  name: string;
  email: string;
  city: string;
  avatarInitials: string;
  availablePoints: number;
  totalEarned: number;
  totalRedeemed: number;
  earnedToday: number;
  savedPlaces: number;
  reviewsCount: number;
  bookingsCount: number;
  couponsCount: number;
  consecutiveDays: number;
  checkedInToday: boolean;
  lastCheckinDate: string;
  weeklyCheckins: { dayLabel: string; completed: boolean; isToday?: boolean }[];
  lastTransaction: string;
  lastTransactionDate: string;
}

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  userName: string;
  type: LoyaltyTransactionType;
  direction: 'Earned' | 'Redeemed';
  points: number;
  balanceAfter: number;
  description: string;
  date: string;
  actor: string;
}

export interface LoyaltyReward {
  id: string;
  merchantId: string;
  merchantName: string;
  categoryTag: 'Coffee' | 'Food' | 'Wellness' | 'Stay';
  name: string;
  description: string;
  image: string;
  originalPrice: number;
  requiredPoints: number;
  totalQuantity: number;
  availableQuantity: number;
  validFrom: string;
  validUntil: string;
  applicableBranches: string[];
  nearestBranch: string;
  distanceKm: number;
  howItWorks: string[];
  status: LoyaltyRewardStatus;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyVoucher {
  id: string;
  voucherCode: string;
  qrPayload: string;
  rewardId: string;
  rewardName: string;
  merchantId: string;
  merchantName: string;
  userId: string;
  userName: string;
  pointsUsed: number;
  originalPrice: number;
  redemptionDate: string;
  expirationDate: string;
  instructions: string;
  applicableBranches: string[];
  applicableBranch: string;
  status: LoyaltyVoucherStatus;
  redeemedAt?: string;
  redeemedBranch?: string;
}

export interface LoyaltySettlementRecord {
  id: string;
  merchantId: string;
  merchantName: string;
  rewardId: string;
  rewardName: string;
  redemptionQuantity: number;
  originalPrice: number;
  merchantContribution: number;
  platformSubsidy: number;
  settlementAmount: number;
  settlementStatus: LoyaltySettlementStatus;
  period: string;
}

export interface LoyaltyTrendPoint {
  label: string;
  earned: number;
  redeemed: number;
  redemptions: number;
}

// ============================================================================
// Shared Merchant Branches Directory (Mock Prototype)
// ============================================================================

export const MERCHANT_BRANCHES_BY_ID: Record<string, string[]> = {
  m_malis: ['Norodom Courtyard (Phnom Penh)', 'Siem Reap Riverfront'],
  m_brown: [
    'BKK1 Flagship (St. 57)',
    'Riverside Boulevard',
    'TK Avenue Mall',
    'Aeon Mall Sen Sok',
  ],
  m_bodia: ['Daun Penh Riverside', 'BKK1 Sanctuary', 'Old Market Siem Reap'],
  m_sora: ['Vattanac Capital Level 37'],
  m_mekong_grill: ['Bassac Lane Terrace', 'Chroy Changvar Riverfront'],
  m_craft_mall: ['Central Atrium BKK1', 'Koh Pich Pavilion'],
  m_mekong_cruise: ['Sisowath Quay Pier 2'],
  m_padel_club: ['Chroy Changvar Courts', 'Boeung Kak Arena'],
  m_atelier_fun: ['Street 240 Studio'],
};

export function getBranchesForMerchant(merchantId: string, fallbackDistrict?: string): string[] {
  return (
    MERCHANT_BRANCHES_BY_ID[merchantId] ?? [
      `${fallbackDistrict || 'Main'} Branch`,
      'City Center Flagship',
    ]
  );
}

// ============================================================================
// Initial Seed Data
// ============================================================================

export const REWARD_IMG = {
  icedLatte: '/src/assets/images/reward_iced_latte_1796293549291.jpg',
  khmerDish: '/src/assets/images/reward_khmer_dish_1796293549705.jpg',
  pastryBox: '/src/assets/images/reward_pastry_box_1796293549582.jpg',
  spaCompress: '/src/assets/images/reward_spa_compress_1796293550594.jpg',
  malis: IMG.malis,
  roastery: IMG.roastery,
  spa: IMG.spa,
  hotel: IMG.hotel,
};

const INITIAL_POINTS_SETTINGS: LoyaltyPointsSettings = {
  enabled: true,
  pointsName: 'TopGo Points',
  pointsExpiration: 'No Expiration',
  automaticExpiration: 'Disabled',
  dailyEarningLimit: 500,
  maxPointsPerUser: 50000,
};

const INITIAL_EARNING_METHODS: LoyaltyEarningMethod[] = [
  {
    id: 'earn_daily_checkin',
    methodKey: 'daily_checkin',
    label: 'Daily Check-in',
    enabled: true,
    pointsAmount: 5,
    pointsDisplayLabel: '5 pts / day',
    triggerConditions: 'User taps Check In on the Daily Check-in screen (one check-in per day)',
    dailyLimit: 1,
    monthlyLimit: 31,
    description: 'Check in once daily in the TopGo app to collect instant loyalty points.',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    oneCheckinPerDay: true,
  },
  {
    id: 'earn_consecutive_checkin',
    methodKey: 'consecutive_checkin',
    label: 'Consecutive Check-in',
    enabled: true,
    pointsAmount: 10,
    pointsDisplayLabel: '10 pts bonus',
    triggerConditions: 'Complete 7 consecutive daily check-ins without missing a calendar day',
    dailyLimit: 1,
    monthlyLimit: 4,
    description: 'Build a daily streak to unlock extra bonus points on milestone days.',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    consecutiveDaysRequired: 7,
    resetRule: 'Resets streak counter to Day 1 if a calendar day is missed',
  },
  {
    id: 'earn_write_review',
    methodKey: 'write_review',
    label: 'Write a Review',
    enabled: true,
    pointsAmount: 10,
    pointsDisplayLabel: '10 pts / review',
    triggerConditions: 'Verified shop review with 20+ characters approved by moderation',
    dailyLimit: 3,
    monthlyLimit: 30,
    description: 'Share an authentic dining, coffee, or service review after visiting a partner.',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    approvalRequirement: 'Approved by Platform Content Audit',
  },
  {
    id: 'earn_upload_photos',
    methodKey: 'upload_photos',
    label: 'Upload Photos',
    enabled: true,
    pointsAmount: 5,
    pointsDisplayLabel: '5 pts / photo',
    triggerConditions: 'Clear venue or dish photo attached to review or community post',
    dailyLimit: 5,
    monthlyLimit: 50,
    description: 'Upload helpful venue, menu, or atmosphere photos for fellow explorers.',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    approvalRequirement: 'Auto-checked & approved by Content Audit',
  },
  {
    id: 'earn_complete_booking',
    methodKey: 'complete_booking',
    label: 'Complete Booking',
    enabled: true,
    pointsAmount: 25,
    pointsDisplayLabel: '25 pts / booking',
    triggerConditions: 'Reservation or spa appointment marked Completed by merchant',
    dailyLimit: 3,
    monthlyLimit: 25,
    description: 'Earn points automatically when your confirmed TopGo booking is completed.',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    bookingCalculationMode: 'fixed',
    bookingPercentageRate: 5,
    qualifyingBookingStatus: 'Completed',
  },
  {
    id: 'earn_referral',
    methodKey: 'referral',
    label: 'Referral',
    enabled: true,
    pointsAmount: 50,
    pointsDisplayLabel: '50 pts referrer',
    triggerConditions: 'Invited friend registers with referral code & completes first visit',
    dailyLimit: 5,
    monthlyLimit: 30,
    description: 'Invite friends to TopGo and both earn bonus points on their first activity.',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    referrerReward: 50,
    newUserReward: 30,
    qualifyingActivityBonus: 25,
    qualifyingActivityRule: 'Friend completes first booking or claims first deal',
  },
  {
    id: 'earn_campaign',
    methodKey: 'campaign',
    label: 'Campaign',
    enabled: true,
    pointsAmount: 80,
    pointsDisplayLabel: '80 pts campaign',
    triggerConditions: 'Visit 2 partner cafés or restaurants during the weekend festival',
    dailyLimit: 1,
    monthlyLimit: 4,
    description: 'Limited-time seasonal discovery challenges across Phnom Penh & Siem Reap.',
    startDate: '2026-11-15',
    endDate: '2026-12-31',
    campaignName: 'Phnom Penh Heritage & Coffee Trail',
    eligibilityConditions: 'Minimum $8 spend or verified check-in at 2 participating venues',
  },
];

const INITIAL_MEMBERSHIP_LEVELS: LoyaltyMembershipLevel[] = [
  {
    id: 'lvl_bronze',
    name: 'Bronze',
    icon: 'Award',
    pointsThreshold: 0,
    benefits: [
      'Standard earning rates on check-ins and reviews',
      'Access to all public TopGo Partner Rewards',
    ],
    displayOrder: 1,
    status: 'Active',
  },
  {
    id: 'lvl_silver',
    name: 'Silver',
    icon: 'Star',
    pointsThreshold: 500,
    benefits: [
      'Priority table booking confirmation at Food partners',
      'Early access to seasonal café reward drops',
      'Birthday bonus +25 points',
    ],
    displayOrder: 2,
    status: 'Active',
  },
  {
    id: 'lvl_gold',
    name: 'Gold',
    icon: 'Crown',
    pointsThreshold: 1500,
    benefits: [
      'Complimentary welcome drink at select partner cafés',
      'Priority spa & dining waitlist placement',
      'Exclusive Gold member campaign invitations',
    ],
    displayOrder: 3,
    status: 'Active',
  },
  {
    id: 'lvl_platinum',
    name: 'Platinum',
    icon: 'Gem',
    pointsThreshold: 3500,
    benefits: [
      'VIP concierge reservation support in Phnom Penh & Siem Reap',
      'Complimentary room or dessert upgrade when available',
      'Zero-fee voucher validity extension requests',
    ],
    displayOrder: 4,
    status: 'Active',
  },
];

const INITIAL_LOYALTY_USERS: LoyaltyUserProfile[] = [
  {
    userId: 'u_dara',
    name: 'Dara Sok',
    email: 'dara.sok@example.com',
    city: 'Phnom Penh',
    avatarInitials: 'DS',
    availablePoints: 680,
    totalEarned: 1120,
    totalRedeemed: 440,
    earnedToday: 15,
    savedPlaces: 3,
    reviewsCount: 8,
    bookingsCount: 6,
    couponsCount: 2,
    consecutiveDays: 6,
    checkedInToday: false,
    lastCheckinDate: '2026-12-02',
    weeklyCheckins: [
      { dayLabel: 'Mon', completed: true },
      { dayLabel: 'Tue', completed: true },
      { dayLabel: 'Wed', completed: true },
      { dayLabel: 'Thu', completed: true },
      { dayLabel: 'Fri', completed: true },
      { dayLabel: 'Sat', completed: true },
      { dayLabel: 'Sun', completed: false, isToday: true },
    ],
    lastTransaction: '+10 pts · Write a Review (Brown Roastery BKK1)',
    lastTransactionDate: '2026-12-02 16:40',
  },
  {
    userId: 'u_lin',
    name: 'Mei Lin Chen',
    email: 'meilin@example.com',
    city: 'Phnom Penh',
    avatarInitials: 'ML',
    availablePoints: 1840,
    totalEarned: 2490,
    totalRedeemed: 650,
    earnedToday: 5,
    savedPlaces: 5,
    reviewsCount: 14,
    bookingsCount: 9,
    couponsCount: 3,
    consecutiveDays: 4,
    checkedInToday: true,
    lastCheckinDate: '2026-12-03',
    weeklyCheckins: [
      { dayLabel: 'Mon', completed: false },
      { dayLabel: 'Tue', completed: true },
      { dayLabel: 'Wed', completed: true },
      { dayLabel: 'Thu', completed: true },
      { dayLabel: 'Fri', completed: true, isToday: true },
      { dayLabel: 'Sat', completed: false },
      { dayLabel: 'Sun', completed: false },
    ],
    lastTransaction: '+5 pts · Daily Check-in',
    lastTransactionDate: '2026-12-03 08:15',
  },
  {
    userId: 'u_sophea',
    name: 'Sophea Meas',
    email: 'sophea.meas@example.com',
    city: 'Phnom Penh',
    avatarInitials: 'SM',
    availablePoints: 320,
    totalEarned: 470,
    totalRedeemed: 150,
    earnedToday: 0,
    savedPlaces: 4,
    reviewsCount: 5,
    bookingsCount: 3,
    couponsCount: 1,
    consecutiveDays: 2,
    checkedInToday: false,
    lastCheckinDate: '2026-12-02',
    weeklyCheckins: [
      { dayLabel: 'Mon', completed: false },
      { dayLabel: 'Tue', completed: false },
      { dayLabel: 'Wed', completed: true },
      { dayLabel: 'Thu', completed: true },
      { dayLabel: 'Fri', completed: false, isToday: true },
      { dayLabel: 'Sat', completed: false },
      { dayLabel: 'Sun', completed: false },
    ],
    lastTransaction: '-150 pts · Redeemed Iced Signature Latte',
    lastTransactionDate: '2026-11-30 14:20',
  },
  {
    userId: 'u_alex',
    name: 'Alex Mercer',
    email: 'alex.mercer@example.com',
    city: 'Siem Reap',
    avatarInitials: 'AM',
    availablePoints: 3650,
    totalEarned: 4300,
    totalRedeemed: 650,
    earnedToday: 25,
    savedPlaces: 6,
    reviewsCount: 19,
    bookingsCount: 11,
    couponsCount: 2,
    consecutiveDays: 5,
    checkedInToday: true,
    lastCheckinDate: '2026-12-03',
    weeklyCheckins: [
      { dayLabel: 'Mon', completed: true },
      { dayLabel: 'Tue', completed: true },
      { dayLabel: 'Wed', completed: true },
      { dayLabel: 'Thu', completed: true },
      { dayLabel: 'Fri', completed: true, isToday: true },
      { dayLabel: 'Sat', completed: false },
      { dayLabel: 'Sun', completed: false },
    ],
    lastTransaction: '+25 pts · Completed Booking at Malis',
    lastTransactionDate: '2026-12-03 11:05',
  },
];

const INITIAL_REWARDS: LoyaltyReward[] = [
  {
    id: 'rew_brown_latte',
    merchantId: 'm_brown',
    merchantName: 'Brown Roastery BKK1',
    categoryTag: 'Coffee',
    name: 'Iced Signature Mondulkiri Latte',
    description:
      'One regular iced latte crafted with single-origin Mondulkiri espresso and cold creamy milk.',
    image: REWARD_IMG.icedLatte,
    originalPrice: 4.2,
    requiredPoints: 150,
    totalQuantity: 120,
    availableQuantity: 84,
    validFrom: '2026-11-01',
    validUntil: '2026-12-31',
    applicableBranches: ['BKK1 Flagship (St. 57)', 'Riverside Boulevard', 'TK Avenue Mall'],
    nearestBranch: 'BKK1 Flagship (St. 57)',
    distanceKm: 0.8,
    howItWorks: [
      'Redeem using your TopGo Points to unlock an instant digital voucher.',
      'Visit any participating Brown Roastery branch before the expiration date.',
      'Present your QR code or Voucher Code at the barista counter before ordering.',
    ],
    status: 'Approved',
    createdAt: '2026-11-01',
    updatedAt: '2026-11-28',
  },
  {
    id: 'rew_brown_pastry',
    merchantId: 'm_brown',
    merchantName: 'Brown Roastery BKK1',
    categoryTag: 'Food',
    name: 'Artisan Croissant & Pastry Duo',
    description:
      'Freshly baked French butter croissant and roasted almond viennoiserie box.',
    image: REWARD_IMG.pastryBox,
    originalPrice: 6.5,
    requiredPoints: 260,
    totalQuantity: 80,
    availableQuantity: 52,
    validFrom: '2026-11-01',
    validUntil: '2026-12-31',
    applicableBranches: ['BKK1 Flagship (St. 57)', 'TK Avenue Mall', 'Aeon Mall Sen Sok'],
    nearestBranch: 'BKK1 Flagship (St. 57)',
    distanceKm: 0.8,
    howItWorks: [
      'Redeem your points to generate a unique in-store pastry voucher.',
      'Valid for dine-in or takeaway while daily bakery batches remain.',
      'Show QR code at cashier to verify and complete redemption.',
    ],
    status: 'Approved',
    createdAt: '2026-11-05',
    updatedAt: '2026-11-29',
  },
  {
    id: 'rew_malis_amok',
    merchantId: 'm_malis',
    merchantName: 'Malis Restaurant',
    categoryTag: 'Food',
    name: 'Signature Khmer Amok & Prawn Tasting Voucher',
    description:
      'Enjoy Malis Signature Fish Amok paired with Kampot pepper prawns for one guest.',
    image: REWARD_IMG.khmerDish,
    originalPrice: 24.0,
    requiredPoints: 600,
    totalQuantity: 50,
    availableQuantity: 31,
    validFrom: '2026-11-10',
    validUntil: '2027-01-31',
    applicableBranches: ['Norodom Courtyard (Phnom Penh)', 'Siem Reap Riverfront'],
    nearestBranch: 'Norodom Courtyard (Phnom Penh)',
    distanceKm: 1.4,
    howItWorks: [
      'Redeem TopGo Points for a unique Malis dining voucher.',
      'Book a table via TopGo or walk in during lunch/dinner service.',
      'Present your voucher QR code to your server prior to billing.',
    ],
    status: 'Approved',
    createdAt: '2026-11-10',
    updatedAt: '2026-12-01',
  },
  {
    id: 'rew_bodia_herbal',
    merchantId: 'm_bodia',
    merchantName: 'Bodia Spa Riverside',
    categoryTag: 'Wellness',
    name: '60-Min Khmer Herbal Compress Upgrade',
    description:
      'Steamed lemongrass & turmeric herbal compress treatment plus complimentary ginger tea.',
    image: REWARD_IMG.spaCompress,
    originalPrice: 32.0,
    requiredPoints: 950,
    totalQuantity: 40,
    availableQuantity: 19,
    validFrom: '2026-11-12',
    validUntil: '2027-02-28',
    applicableBranches: ['Daun Penh Riverside', 'BKK1 Sanctuary'],
    nearestBranch: 'Daun Penh Riverside',
    distanceKm: 2.1,
    howItWorks: [
      'Redeem 950 points to receive your spa voucher in My Rewards.',
      'Reserve your preferred spa time slot at Bodia Spa.',
      'Show your voucher code at reception upon arrival.',
    ],
    status: 'Approved',
    createdAt: '2026-11-12',
    updatedAt: '2026-12-01',
  },
  {
    id: 'rew_mekong_grill_skewers',
    merchantId: 'm_mekong_grill',
    merchantName: 'Mekong River Grill',
    categoryTag: 'Food',
    name: 'Kampot Pepper Beef Skewers & Craft Soda',
    description:
      'Evening grill pairing featuring marinated Kampot pepper beef skewers and citrus soda.',
    image: IMG.bannerDining,
    originalPrice: 12.5,
    requiredPoints: 420,
    totalQuantity: 60,
    availableQuantity: 45,
    validFrom: '2026-11-18',
    validUntil: '2027-01-15',
    applicableBranches: ['Bassac Lane Terrace', 'Chroy Changvar Riverfront'],
    nearestBranch: 'Bassac Lane Terrace',
    distanceKm: 1.7,
    howItWorks: [
      'Redeem points to receive your instant grill voucher.',
      'Present voucher code at either participating terrace branch.',
    ],
    status: 'Pending Approval',
    createdAt: '2026-12-01',
    updatedAt: '2026-12-02',
  },
  {
    id: 'rew_malis_jasmine_tea',
    merchantId: 'm_malis',
    merchantName: 'Malis Restaurant',
    categoryTag: 'Coffee',
    name: 'Handcrafted Lotus & Jasmine Tea Service',
    description:
      'Artisanal Khmer afternoon tea pot with seasonal palm-sugar sweet bites.',
    image: REWARD_IMG.malis,
    originalPrice: 8.5,
    requiredPoints: 280,
    totalQuantity: 40,
    availableQuantity: 40,
    validFrom: '2026-12-01',
    validUntil: '2027-01-31',
    applicableBranches: ['Norodom Courtyard (Phnom Penh)'],
    nearestBranch: 'Norodom Courtyard (Phnom Penh)',
    distanceKm: 1.4,
    howItWorks: [
      'Redeem in-app for afternoon tea voucher.',
      'Valid daily 14:00 – 17:00 at Norodom Courtyard.',
    ],
    status: 'Pending Approval',
    createdAt: '2026-12-02',
    updatedAt: '2026-12-02',
  },
  {
    id: 'rew_malis_dessert_draft',
    merchantId: 'm_malis',
    merchantName: 'Malis Restaurant',
    categoryTag: 'Food',
    name: 'Seasonal Mango Sticky Rice Dessert',
    description: 'Draft seasonal dessert reward awaiting merchant branch confirmation.',
    image: REWARD_IMG.malis,
    originalPrice: 7.0,
    requiredPoints: 240,
    totalQuantity: 30,
    availableQuantity: 30,
    validFrom: '2026-12-10',
    validUntil: '2027-02-10',
    applicableBranches: ['Norodom Courtyard (Phnom Penh)'],
    nearestBranch: 'Norodom Courtyard (Phnom Penh)',
    distanceKm: 1.4,
    howItWorks: ['Present voucher code to server during meal.'],
    status: 'Draft',
    createdAt: '2026-12-02',
    updatedAt: '2026-12-02',
  },
];

const INITIAL_TRANSACTIONS: LoyaltyTransaction[] = [
  {
    id: 'ltx_1',
    userId: 'u_dara',
    userName: 'Dara Sok',
    type: 'Review',
    direction: 'Earned',
    points: 10,
    balanceAfter: 680,
    description: 'Verified review approved — Brown Roastery BKK1',
    date: '2026-12-02 16:40',
    actor: 'Content Moderation',
  },
  {
    id: 'ltx_2',
    userId: 'u_dara',
    userName: 'Dara Sok',
    type: 'Photo Upload',
    direction: 'Earned',
    points: 5,
    balanceAfter: 670,
    description: 'Approved photo upload — Malis Courtyard',
    date: '2026-12-02 12:15',
    actor: 'System Reward Engine',
  },
  {
    id: 'ltx_3',
    userId: 'u_dara',
    userName: 'Dara Sok',
    type: 'Check-in',
    direction: 'Earned',
    points: 5,
    balanceAfter: 665,
    description: 'Daily Check-in (Day 6 streak)',
    date: '2026-12-02 08:20',
    actor: 'User App',
  },
  {
    id: 'ltx_4',
    userId: 'u_dara',
    userName: 'Dara Sok',
    type: 'Booking',
    direction: 'Earned',
    points: 25,
    balanceAfter: 660,
    description: 'Completed table booking at Malis Restaurant',
    date: '2026-12-01 20:10',
    actor: 'Merchant CMS',
  },
  {
    id: 'ltx_5',
    userId: 'u_dara',
    userName: 'Dara Sok',
    type: 'Reward Redemption',
    direction: 'Redeemed',
    points: -150,
    balanceAfter: 635,
    description: 'Redeemed: Iced Signature Mondulkiri Latte (Brown Roastery)',
    date: '2026-11-30 15:05',
    actor: 'User App',
  },
  {
    id: 'ltx_6',
    userId: 'u_dara',
    userName: 'Dara Sok',
    type: 'Referral',
    direction: 'Earned',
    points: 50,
    balanceAfter: 785,
    description: 'Referral bonus — Sophea Meas completed first booking',
    date: '2026-11-28 11:30',
    actor: 'Referral Engine',
  },
  {
    id: 'ltx_7',
    userId: 'u_dara',
    userName: 'Dara Sok',
    type: 'Campaign',
    direction: 'Earned',
    points: 80,
    balanceAfter: 735,
    description: 'Phnom Penh Heritage & Coffee Trail milestone completed',
    date: '2026-11-26 17:45',
    actor: 'Campaign Engine',
  },
  {
    id: 'ltx_8',
    userId: 'u_lin',
    userName: 'Mei Lin Chen',
    type: 'Check-in',
    direction: 'Earned',
    points: 5,
    balanceAfter: 1840,
    description: 'Daily Check-in (Day 4 streak)',
    date: '2026-12-03 08:15',
    actor: 'User App',
  },
  {
    id: 'ltx_9',
    userId: 'u_lin',
    userName: 'Mei Lin Chen',
    type: 'Consecutive Check-in',
    direction: 'Earned',
    points: 10,
    balanceAfter: 1835,
    description: '7-day consecutive check-in streak bonus',
    date: '2026-11-29 09:00',
    actor: 'User App',
  },
  {
    id: 'ltx_10',
    userId: 'u_sophea',
    userName: 'Sophea Meas',
    type: 'Reward Redemption',
    direction: 'Redeemed',
    points: -150,
    balanceAfter: 320,
    description: 'Redeemed: Iced Signature Mondulkiri Latte',
    date: '2026-11-30 14:20',
    actor: 'User App',
  },
  {
    id: 'ltx_11',
    userId: 'u_alex',
    userName: 'Alex Mercer',
    type: 'Booking',
    direction: 'Earned',
    points: 25,
    balanceAfter: 3650,
    description: 'Completed booking at Malis Restaurant',
    date: '2026-12-03 11:05',
    actor: 'Merchant CMS',
  },
  {
    id: 'ltx_12',
    userId: 'u_alex',
    userName: 'Alex Mercer',
    type: 'Admin Adjustment',
    direction: 'Earned',
    points: 100,
    balanceAfter: 3625,
    description: 'Platinum welcome adjustment — Hospitality VIP migration',
    date: '2026-11-25 10:00',
    actor: 'Ram (Super Admin)',
  },
];

const INITIAL_VOUCHERS: LoyaltyVoucher[] = [
  {
    id: 'lv_101',
    voucherCode: 'TG-BRW-4821',
    qrPayload: 'TOPGO:VOUCHER:TG-BRW-4821:rew_brown_latte',
    rewardId: 'rew_brown_latte',
    rewardName: 'Iced Signature Mondulkiri Latte',
    merchantId: 'm_brown',
    merchantName: 'Brown Roastery BKK1',
    userId: 'u_dara',
    userName: 'Dara Sok',
    pointsUsed: 150,
    originalPrice: 4.2,
    redemptionDate: '2026-11-30 15:05',
    expirationDate: '2026-12-30',
    instructions: 'Show QR code or TG-BRW-4821 at the Brown Roastery cashier before ordering.',
    applicableBranches: ['BKK1 Flagship (St. 57)', 'Riverside Boulevard', 'TK Avenue Mall'],
    applicableBranch: 'BKK1 Flagship (St. 57)',
    status: 'Available',
  },
  {
    id: 'lv_102',
    voucherCode: 'TG-MLS-9104',
    qrPayload: 'TOPGO:VOUCHER:TG-MLS-9104:rew_malis_amok',
    rewardId: 'rew_malis_amok',
    rewardName: 'Signature Khmer Amok & Prawn Tasting Voucher',
    merchantId: 'm_malis',
    merchantName: 'Malis Restaurant',
    userId: 'u_dara',
    userName: 'Dara Sok',
    pointsUsed: 600,
    originalPrice: 24.0,
    redemptionDate: '2026-11-22 18:10',
    expirationDate: '2026-12-22',
    instructions: 'Present code TG-MLS-9104 to your server upon arrival at Malis Restaurant.',
    applicableBranches: ['Norodom Courtyard (Phnom Penh)', 'Siem Reap Riverfront'],
    applicableBranch: 'Norodom Courtyard (Phnom Penh)',
    status: 'Available',
  },
  {
    id: 'lv_103',
    voucherCode: 'TG-BRW-3319',
    qrPayload: 'TOPGO:VOUCHER:TG-BRW-3319:rew_brown_pastry',
    rewardId: 'rew_brown_pastry',
    rewardName: 'Artisan Croissant & Pastry Duo',
    merchantId: 'm_brown',
    merchantName: 'Brown Roastery BKK1',
    userId: 'u_lin',
    userName: 'Mei Lin Chen',
    pointsUsed: 260,
    originalPrice: 6.5,
    redemptionDate: '2026-11-25 10:12',
    expirationDate: '2026-12-25',
    instructions: 'Present QR code at bakery counter for dine-in or takeaway box.',
    applicableBranches: ['BKK1 Flagship (St. 57)', 'TK Avenue Mall', 'Aeon Mall Sen Sok'],
    applicableBranch: 'TK Avenue Mall',
    status: 'Redeemed',
    redeemedAt: '2026-11-27 09:45',
    redeemedBranch: 'TK Avenue Mall',
  },
  {
    id: 'lv_104',
    voucherCode: 'TG-BDA-2088',
    qrPayload: 'TOPGO:VOUCHER:TG-BDA-2088:rew_bodia_herbal',
    rewardId: 'rew_bodia_herbal',
    rewardName: '60-Min Khmer Herbal Compress Upgrade',
    merchantId: 'm_bodia',
    merchantName: 'Bodia Spa Riverside',
    userId: 'u_dara',
    userName: 'Dara Sok',
    pointsUsed: 950,
    originalPrice: 32.0,
    redemptionDate: '2026-10-05 14:00',
    expirationDate: '2026-11-05',
    instructions: 'Present code at Bodia Spa reception 15 mins prior to treatment.',
    applicableBranches: ['Daun Penh Riverside', 'BKK1 Sanctuary'],
    applicableBranch: 'Daun Penh Riverside',
    status: 'Expired',
  },
  {
    id: 'lv_105',
    voucherCode: 'TG-BRW-5112',
    qrPayload: 'TOPGO:VOUCHER:TG-BRW-5112:rew_brown_latte',
    rewardId: 'rew_brown_latte',
    rewardName: 'Iced Signature Mondulkiri Latte',
    merchantId: 'm_brown',
    merchantName: 'Brown Roastery BKK1',
    userId: 'u_sophea',
    userName: 'Sophea Meas',
    pointsUsed: 150,
    originalPrice: 4.2,
    redemptionDate: '2026-11-30 14:20',
    expirationDate: '2026-12-30',
    instructions: 'Present QR code at Brown Roastery counter before payment.',
    applicableBranches: ['BKK1 Flagship (St. 57)', 'Riverside Boulevard', 'TK Avenue Mall'],
    applicableBranch: 'BKK1 Flagship (St. 57)',
    status: 'Available',
  },
];

const INITIAL_SETTLEMENTS: LoyaltySettlementRecord[] = [
  {
    id: 'set_1',
    merchantId: 'm_brown',
    merchantName: 'Brown Roastery BKK1',
    rewardId: 'rew_brown_latte',
    rewardName: 'Iced Signature Mondulkiri Latte',
    redemptionQuantity: 36,
    originalPrice: 4.2,
    merchantContribution: 54.0,
    platformSubsidy: 72.0,
    settlementAmount: 72.0,
    settlementStatus: 'Completed',
    period: '2026-11',
  },
  {
    id: 'set_2',
    merchantId: 'm_brown',
    merchantName: 'Brown Roastery BKK1',
    rewardId: 'rew_brown_pastry',
    rewardName: 'Artisan Croissant & Pastry Duo',
    redemptionQuantity: 28,
    originalPrice: 6.5,
    merchantContribution: 70.0,
    platformSubsidy: 84.0,
    settlementAmount: 84.0,
    settlementStatus: 'Pending',
    period: '2026-12',
  },
  {
    id: 'set_3',
    merchantId: 'm_malis',
    merchantName: 'Malis Restaurant',
    rewardId: 'rew_malis_amok',
    rewardName: 'Signature Khmer Amok & Prawn Tasting Voucher',
    redemptionQuantity: 19,
    originalPrice: 24.0,
    merchantContribution: 190.0,
    platformSubsidy: 190.0,
    settlementAmount: 190.0,
    settlementStatus: 'Pending',
    period: '2026-12',
  },
  {
    id: 'set_4',
    merchantId: 'm_bodia',
    merchantName: 'Bodia Spa Riverside',
    rewardId: 'rew_bodia_herbal',
    rewardName: '60-Min Khmer Herbal Compress Upgrade',
    redemptionQuantity: 21,
    originalPrice: 32.0,
    merchantContribution: 252.0,
    platformSubsidy: 315.0,
    settlementAmount: 315.0,
    settlementStatus: 'Completed',
    period: '2026-11',
  },
];

const INITIAL_TREND_SERIES: LoyaltyTrendPoint[] = [
  { label: 'Nov 27', earned: 620, redeemed: 310, redemptions: 4 },
  { label: 'Nov 28', earned: 740, redeemed: 420, redemptions: 6 },
  { label: 'Nov 29', earned: 890, redeemed: 560, redemptions: 8 },
  { label: 'Nov 30', earned: 810, redeemed: 600, redemptions: 7 },
  { label: 'Dec 01', earned: 960, redeemed: 450, redemptions: 5 },
  { label: 'Dec 02', earned: 1120, redeemed: 690, redemptions: 9 },
  { label: 'Dec 03', earned: 845, redeemed: 410, redemptions: 6 },
];

// ============================================================================
// Context Definition
// ============================================================================

interface LoyaltyPrototypeContextValue {
  pointsSettings: LoyaltyPointsSettings;
  earningMethods: LoyaltyEarningMethod[];
  membershipLevels: LoyaltyMembershipLevel[];
  loyaltyUsers: LoyaltyUserProfile[];
  transactions: LoyaltyTransaction[];
  rewards: LoyaltyReward[];
  vouchers: LoyaltyVoucher[];
  settlements: LoyaltySettlementRecord[];
  trendSeries: LoyaltyTrendPoint[];

  activeLoyaltyUser: LoyaltyUserProfile;
  getUserMembershipStatus: (points: number) => {
    currentLevel: LoyaltyMembershipLevel;
    nextLevel: LoyaltyMembershipLevel | null;
    progressPct: number;
    pointsToNext: number;
  };

  // Platform CMS actions
  updatePointsSettings: (next: LoyaltyPointsSettings) => void;
  updateEarningMethod: (updated: LoyaltyEarningMethod) => void;
  adjustUserPoints: (params: {
    userId: string;
    mode: 'add' | 'deduct';
    amount: number;
    reason: string;
  }) => { ok: boolean; error?: string };
  saveMembershipLevel: (level: LoyaltyMembershipLevel) => { ok: boolean; error?: string };
  toggleMembershipLevelStatus: (id: string) => void;
  moderateReward: (
    id: string,
    action: 'approve' | 'reject' | 'request_changes' | 'activate' | 'deactivate',
    note?: string
  ) => void;
  markSettlementCompleted: (id: string) => void;

  // Merchant CMS actions
  saveMerchantReward: (params: {
    id?: string;
    merchantId: string;
    merchantName: string;
    categoryTag: LoyaltyReward['categoryTag'];
    name: string;
    description: string;
    image: string;
    originalPrice: number;
    requiredPoints: number;
    availableQuantity: number;
    validFrom: string;
    validUntil: string;
    applicableBranches: string[];
    submitForApproval: boolean;
  }) => { ok: boolean; error?: string; reward?: LoyaltyReward };
  verifyVoucherCode: (
    code: string,
    merchantId: string
  ) => { ok: boolean; voucher?: LoyaltyVoucher; error?: string };
  confirmVoucherRedemption: (
    voucherId: string,
    merchantId: string,
    branchName: string
  ) => { ok: boolean; voucher?: LoyaltyVoucher; error?: string };

  // User App actions
  performUserCheckin: (userId?: string) => {
    ok: boolean;
    awardedPoints?: number;
    bonusAwarded?: number;
    newStreak?: number;
    error?: string;
  };
  redeemUserReward: (
    rewardId: string,
    userId?: string
  ) => { ok: boolean; voucher?: LoyaltyVoucher; error?: string };
}

const LoyaltyPrototypeContext = createContext<LoyaltyPrototypeContextValue | null>(null);

function stampNow(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.toISOString().slice(0, 10)} ${hh}:${mm}`;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function generateVoucherCode(merchantName: string): string {
  const prefix =
    merchantName
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'TGO';
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `TG-${prefix}-${digits}`;
}

export const LoyaltyPrototypeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { state, showToast } = useTopGo();

  const [pointsSettings, setPointsSettings] =
    useState<LoyaltyPointsSettings>(INITIAL_POINTS_SETTINGS);
  const [earningMethods, setEarningMethods] =
    useState<LoyaltyEarningMethod[]>(INITIAL_EARNING_METHODS);
  const [membershipLevels, setMembershipLevels] =
    useState<LoyaltyMembershipLevel[]>(INITIAL_MEMBERSHIP_LEVELS);
  const [loyaltyUsers, setLoyaltyUsers] =
    useState<LoyaltyUserProfile[]>(INITIAL_LOYALTY_USERS);
  const [transactions, setTransactions] =
    useState<LoyaltyTransaction[]>(INITIAL_TRANSACTIONS);
  const [rewards, setRewards] = useState<LoyaltyReward[]>(INITIAL_REWARDS);
  const [vouchers, setVouchers] = useState<LoyaltyVoucher[]>(INITIAL_VOUCHERS);
  const [settlements, setSettlements] =
    useState<LoyaltySettlementRecord[]>(INITIAL_SETTLEMENTS);
  const [trendSeries, setTrendSeries] = useState<LoyaltyTrendPoint[]>(INITIAL_TREND_SERIES);

  const activeLoyaltyUser = useMemo(() => {
    return (
      loyaltyUsers.find((u) => u.userId === state.currentUserId) ??
      loyaltyUsers[0]
    );
  }, [loyaltyUsers, state.currentUserId]);

  const getUserMembershipStatus = useCallback(
    (points: number) => {
      const activeTiers = membershipLevels
        .filter((m) => m.status === 'Active')
        .sort((a, b) => a.pointsThreshold - b.pointsThreshold || a.displayOrder - b.displayOrder);
      const fallback = membershipLevels[0];
      if (activeTiers.length === 0) {
        return {
          currentLevel: fallback,
          nextLevel: null,
          progressPct: 100,
          pointsToNext: 0,
        };
      }
      let currentLevel = activeTiers[0];
      for (const tier of activeTiers) {
        if (points >= tier.pointsThreshold) {
          currentLevel = tier;
        }
      }
      const currentIdx = activeTiers.findIndex((t) => t.id === currentLevel.id);
      const nextLevel =
        currentIdx >= 0 && currentIdx + 1 < activeTiers.length
          ? activeTiers[currentIdx + 1]
          : null;
      if (!nextLevel) {
        return {
          currentLevel,
          nextLevel: null,
          progressPct: 100,
          pointsToNext: 0,
        };
      }
      const span = Math.max(1, nextLevel.pointsThreshold - currentLevel.pointsThreshold);
      const gained = Math.max(0, points - currentLevel.pointsThreshold);
      const progressPct = Math.min(100, Math.round((gained / span) * 100));
      const pointsToNext = Math.max(0, nextLevel.pointsThreshold - points);
      return { currentLevel, nextLevel, progressPct, pointsToNext };
    },
    [membershipLevels]
  );

  // --------------------------------------------------------------------------
  // Platform CMS Actions
  // --------------------------------------------------------------------------

  const updatePointsSettings = useCallback(
    (next: LoyaltyPointsSettings) => {
      setPointsSettings({
        ...next,
        pointsExpiration: 'No Expiration',
        automaticExpiration: 'Disabled',
      });
      showToast('Points settings updated across all TopGo prototype systems.');
    },
    [showToast]
  );

  const updateEarningMethod = useCallback(
    (updated: LoyaltyEarningMethod) => {
      let displayLabel = `${updated.pointsAmount} pts`;
      if (updated.methodKey === 'daily_checkin') {
        displayLabel = `${updated.pointsAmount} pts / day`;
      } else if (updated.methodKey === 'consecutive_checkin') {
        displayLabel = `${updated.pointsAmount} pts bonus`;
      } else if (updated.methodKey === 'write_review') {
        displayLabel = `${updated.pointsAmount} pts / review`;
      } else if (updated.methodKey === 'upload_photos') {
        displayLabel = `${updated.pointsAmount} pts / photo`;
      } else if (updated.methodKey === 'complete_booking') {
        displayLabel =
          updated.bookingCalculationMode === 'percentage'
            ? `${updated.bookingPercentageRate ?? 5}% of booking`
            : `${updated.pointsAmount} pts / booking`;
      } else if (updated.methodKey === 'referral') {
        displayLabel = `${updated.referrerReward ?? updated.pointsAmount} pts referrer`;
      } else if (updated.methodKey === 'campaign') {
        displayLabel = `${updated.pointsAmount} pts campaign`;
      }

      setEarningMethods((prev) =>
        prev.map((m) =>
          m.id === updated.id ? { ...updated, pointsDisplayLabel: displayLabel } : m
        )
      );
      showToast(`Saved "${updated.label}" earning rule.`);
    },
    [showToast]
  );

  const adjustUserPoints: LoyaltyPrototypeContextValue['adjustUserPoints'] = useCallback(
    ({ userId, mode, amount, reason }) => {
      const cleanAmount = Math.floor(Math.abs(amount));
      const cleanReason = reason.trim();
      if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
        return { ok: false, error: 'Please enter a positive points amount.' };
      }
      if (cleanReason.length < 3) {
        return { ok: false, error: 'Please enter a reason (at least 3 characters).' };
      }
      const target = loyaltyUsers.find((u) => u.userId === userId);
      if (!target) {
        return { ok: false, error: 'User not found.' };
      }
      const delta = mode === 'add' ? cleanAmount : -cleanAmount;
      if (mode === 'deduct' && target.availablePoints < cleanAmount) {
        return {
          ok: false,
          error: `${target.name} only has ${target.availablePoints} available points.`,
        };
      }
      const nextBalance = Math.min(
        pointsSettings.maxPointsPerUser,
        Math.max(0, target.availablePoints + delta)
      );
      const actualDelta = nextBalance - target.availablePoints;
      const now = stampNow();

      setLoyaltyUsers((prev) =>
        prev.map((u) =>
          u.userId === userId
            ? {
                ...u,
                availablePoints: nextBalance,
                totalEarned: actualDelta > 0 ? u.totalEarned + actualDelta : u.totalEarned,
                totalRedeemed:
                  actualDelta < 0 ? u.totalRedeemed + Math.abs(actualDelta) : u.totalRedeemed,
                lastTransaction: `${actualDelta >= 0 ? `+${actualDelta}` : actualDelta} pts · ${cleanReason}`,
                lastTransactionDate: now,
              }
            : u
        )
      );

      const tx: LoyaltyTransaction = {
        id: `ltx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        userId: target.userId,
        userName: target.name,
        type: 'Admin Adjustment',
        direction: actualDelta >= 0 ? 'Earned' : 'Redeemed',
        points: actualDelta,
        balanceAfter: nextBalance,
        description: `Admin Adjustment: ${cleanReason}`,
        date: now,
        actor: 'Ram (Super Admin)',
      };
      setTransactions((prev) => [tx, ...prev]);

      setTrendSeries((prev) =>
        prev.map((pt, idx) =>
          idx === prev.length - 1
            ? {
                ...pt,
                earned: pt.earned + (actualDelta > 0 ? actualDelta : 0),
                redeemed: pt.redeemed + (actualDelta < 0 ? Math.abs(actualDelta) : 0),
              }
            : pt
        )
      );

      showToast(
        `Adjusted ${target.name} by ${actualDelta >= 0 ? `+${actualDelta}` : actualDelta} pts.`
      );
      return { ok: true };
    },
    [loyaltyUsers, pointsSettings.maxPointsPerUser, showToast]
  );

  const saveMembershipLevel: LoyaltyPrototypeContextValue['saveMembershipLevel'] =
    useCallback(
      (level) => {
        if (!level.name.trim()) {
          return { ok: false, error: 'Membership name is required.' };
        }
        if (level.pointsThreshold < 0) {
          return { ok: false, error: 'Points threshold cannot be negative.' };
        }
        setMembershipLevels((prev) =>
          prev
            .map((m) => (m.id === level.id ? { ...level, name: level.name.trim() } : m))
            .sort((a, b) => a.displayOrder - b.displayOrder)
        );
        showToast(`Updated "${level.name.trim()}" membership tier.`);
        return { ok: true };
      },
      [showToast]
    );

  const toggleMembershipLevelStatus = useCallback(
    (id: string) => {
      setMembershipLevels((prev) =>
        prev.map((m) =>
          m.id === id
            ? { ...m, status: m.status === 'Active' ? 'Inactive' : 'Active' }
            : m
        )
      );
      showToast('Membership tier status updated.');
    },
    [showToast]
  );

  const moderateReward: LoyaltyPrototypeContextValue['moderateReward'] = useCallback(
    (id, action, note) => {
      const now = new Date().toISOString().slice(0, 10);
      setRewards((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          if (action === 'approve') {
            return { ...r, status: 'Approved', reviewNote: note || undefined, updatedAt: now };
          }
          if (action === 'reject') {
            return {
              ...r,
              status: 'Rejected',
              reviewNote: note?.trim() || 'Rejected by Platform Admin.',
              updatedAt: now,
            };
          }
          if (action === 'request_changes') {
            return {
              ...r,
              status: 'Draft',
              reviewNote:
                note?.trim() || 'Platform Admin requested updates before approval.',
              updatedAt: now,
            };
          }
          if (action === 'activate') {
            return { ...r, status: 'Approved', updatedAt: now };
          }
          return { ...r, status: 'Inactive', updatedAt: now };
        })
      );

      const labelMap: Record<typeof action, string> = {
        approve: 'Reward approved and published to User App.',
        reject: 'Reward rejected.',
        request_changes: 'Returned reward to Draft with change request.',
        activate: 'Reward activated in User App.',
        deactivate: 'Reward deactivated from User App.',
      };
      showToast(labelMap[action]);
    },
    [showToast]
  );

  const markSettlementCompleted = useCallback(
    (id: string) => {
      setSettlements((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, settlementStatus: 'Completed' } : s
        )
      );
      showToast('Merchant settlement marked as Completed.');
    },
    [showToast]
  );

  // --------------------------------------------------------------------------
  // Merchant CMS Actions
  // --------------------------------------------------------------------------

  const saveMerchantReward: LoyaltyPrototypeContextValue['saveMerchantReward'] =
    useCallback(
      (params) => {
        if (!params.name.trim()) {
          return { ok: false, error: 'Reward name is required.' };
        }
        if (!params.image.trim()) {
          return { ok: false, error: 'Please upload or choose a reward image.' };
        }
        if (params.requiredPoints <= 0) {
          return { ok: false, error: 'Required points must be greater than 0.' };
        }
        if (params.availableQuantity < 0) {
          return { ok: false, error: 'Available quantity cannot be negative.' };
        }
        if (params.applicableBranches.length === 0) {
          return { ok: false, error: 'Select at least one applicable shop branch.' };
        }

        const today = new Date().toISOString().slice(0, 10);
        const existing = params.id ? rewards.find((r) => r.id === params.id) : undefined;
        const nextStatus: LoyaltyRewardStatus = params.submitForApproval
          ? 'Pending Approval'
          : existing?.status === 'Approved'
          ? 'Pending Approval'
          : 'Draft';

        const saved: LoyaltyReward = {
          id: params.id || `rew_${Date.now().toString(36)}`,
          merchantId: params.merchantId,
          merchantName: params.merchantName,
          categoryTag: params.categoryTag,
          name: params.name.trim(),
          description: params.description.trim() || 'Exclusive partner loyalty reward.',
          image: params.image.trim(),
          originalPrice: Number(params.originalPrice.toFixed(2)),
          requiredPoints: Math.round(params.requiredPoints),
          totalQuantity: existing
            ? Math.max(existing.totalQuantity, params.availableQuantity)
            : params.availableQuantity,
          availableQuantity: Math.round(params.availableQuantity),
          validFrom: params.validFrom || today,
          validUntil: params.validUntil || addDaysIso(60),
          applicableBranches: params.applicableBranches,
          nearestBranch: params.applicableBranches[0],
          distanceKm: existing?.distanceKm ?? 1.2,
          howItWorks: existing?.howItWorks ?? [
            'Redeem with your TopGo Points to generate a digital QR voucher.',
            `Visit any selected ${params.merchantName} branch before expiration.`,
            'Present your voucher QR code to staff before payment.',
          ],
          status: nextStatus,
          reviewNote: undefined,
          createdAt: existing?.createdAt ?? today,
          updatedAt: today,
        };

        setRewards((prev) =>
          params.id ? prev.map((r) => (r.id === params.id ? saved : r)) : [saved, ...prev]
        );
        showToast(
          params.submitForApproval
            ? `"${saved.name}" submitted to Platform CMS for approval.`
            : `Saved "${saved.name}" as Draft.`
        );
        return { ok: true, reward: saved };
      },
      [rewards, showToast]
    );

  const verifyVoucherCode: LoyaltyPrototypeContextValue['verifyVoucherCode'] =
    useCallback(
      (rawCode, merchantId) => {
        const normalized = rawCode.trim().toUpperCase();
        if (!normalized) {
          return { ok: false, error: 'Please enter or scan a voucher code.' };
        }
        const match = vouchers.find(
          (v) => v.voucherCode.toUpperCase() === normalized
        );
        if (!match) {
          return {
            ok: false,
            error: `Voucher code "${normalized}" was not found.`,
          };
        }
        if (match.merchantId !== merchantId) {
          return {
            ok: false,
            error: `Voucher "${normalized}" belongs to ${match.merchantName}, not the currently selected merchant store.`,
          };
        }
        return { ok: true, voucher: match };
      },
      [vouchers]
    );

  const confirmVoucherRedemption: LoyaltyPrototypeContextValue['confirmVoucherRedemption'] =
    useCallback(
      (voucherId, merchantId, branchName) => {
        const target = vouchers.find((v) => v.id === voucherId);
        if (!target) {
          return { ok: false, error: 'Voucher record not found.' };
        }
        if (target.merchantId !== merchantId) {
          return {
            ok: false,
            error: 'This voucher cannot be redeemed at another merchant store.',
          };
        }
        if (target.status === 'Redeemed') {
          return {
            ok: false,
            error: `Duplicate redemption blocked: Voucher ${target.voucherCode} was already redeemed on ${target.redeemedAt ?? 'a previous visit'}.`,
          };
        }
        if (target.status === 'Expired') {
          return {
            ok: false,
            error: `Voucher ${target.voucherCode} expired on ${target.expirationDate}.`,
          };
        }

        const now = stampNow();
        const chosenBranch = branchName || target.applicableBranch;
        const updatedVoucher: LoyaltyVoucher = {
          ...target,
          status: 'Redeemed',
          redeemedAt: now,
          redeemedBranch: chosenBranch,
          applicableBranch: chosenBranch,
        };

        setVouchers((prev) =>
          prev.map((v) => (v.id === voucherId ? updatedVoucher : v))
        );

        // Update or add Settlement record for Platform CMS & Merchant CMS
        setSettlements((prev) => {
          const existingIdx = prev.findIndex(
            (s) => s.merchantId === merchantId && s.rewardId === target.rewardId
          );
          const contribDelta = Number((target.originalPrice * 0.35).toFixed(2));
          const subsidyDelta = Number((target.originalPrice * 0.45).toFixed(2));
          if (existingIdx >= 0) {
            return prev.map((s, idx) =>
              idx === existingIdx
                ? {
                    ...s,
                    redemptionQuantity: s.redemptionQuantity + 1,
                    merchantContribution: Number(
                      (s.merchantContribution + contribDelta).toFixed(2)
                    ),
                    platformSubsidy: Number(
                      (s.platformSubsidy + subsidyDelta).toFixed(2)
                    ),
                    settlementAmount: Number(
                      (s.settlementAmount + subsidyDelta).toFixed(2)
                    ),
                    settlementStatus: 'Pending',
                  }
                : s
            );
          }
          const newRec: LoyaltySettlementRecord = {
            id: `set_${Date.now().toString(36)}`,
            merchantId: target.merchantId,
            merchantName: target.merchantName,
            rewardId: target.rewardId,
            rewardName: target.rewardName,
            redemptionQuantity: 1,
            originalPrice: target.originalPrice,
            merchantContribution: contribDelta,
            platformSubsidy: subsidyDelta,
            settlementAmount: subsidyDelta,
            settlementStatus: 'Pending',
            period: now.slice(0, 7),
          };
          return [newRec, ...prev];
        });

        setTrendSeries((prev) =>
          prev.map((pt, idx) =>
            idx === prev.length - 1 ? { ...pt, redemptions: pt.redemptions + 1 } : pt
          )
        );

        showToast(
          `Voucher ${target.voucherCode} confirmed as Redeemed at ${chosenBranch}.`
        );
        return { ok: true, voucher: updatedVoucher };
      },
      [vouchers, showToast]
    );

  // --------------------------------------------------------------------------
  // User App Actions
  // --------------------------------------------------------------------------

  const performUserCheckin: LoyaltyPrototypeContextValue['performUserCheckin'] =
    useCallback(
      (userId) => {
        if (!pointsSettings.enabled) {
          return {
            ok: false,
            error: 'Loyalty System is currently paused by Platform Admin.',
          };
        }
        const dailyRule = earningMethods.find(
          (m) => m.methodKey === 'daily_checkin'
        );
        const streakRule = earningMethods.find(
          (m) => m.methodKey === 'consecutive_checkin'
        );
        if (!dailyRule || !dailyRule.enabled) {
          return {
            ok: false,
            error: 'Daily Check-in earning rule is currently disabled.',
          };
        }
        const target =
          loyaltyUsers.find((u) => u.userId === (userId || activeLoyaltyUser.userId)) ??
          activeLoyaltyUser;
        if (target.checkedInToday && (dailyRule.oneCheckinPerDay ?? true)) {
          return {
            ok: false,
            error: 'You have already checked in today. Come back tomorrow!',
          };
        }

        const nextStreak = target.consecutiveDays + 1;
        const requiredDays = streakRule?.consecutiveDaysRequired ?? 7;
        const streakBonus =
          streakRule?.enabled && nextStreak % requiredDays === 0
            ? streakRule.pointsAmount
            : 0;

        const basePoints = dailyRule.pointsAmount;
        const remainingDailyRoom = Math.max(
          0,
          pointsSettings.dailyEarningLimit - target.earnedToday
        );
        const totalAttempt = basePoints + streakBonus;
        if (remainingDailyRoom <= 0) {
          return {
            ok: false,
            error: `Daily earning limit (${pointsSettings.dailyEarningLimit} pts) reached for today.`,
          };
        }

        const grantedTotal = Math.min(
          totalAttempt,
          remainingDailyRoom,
          Math.max(0, pointsSettings.maxPointsPerUser - target.availablePoints)
        );
        const grantedBase = Math.min(basePoints, grantedTotal);
        const grantedBonus = Math.max(0, grantedTotal - grantedBase);
        const now = stampNow();
        const todayIso = now.slice(0, 10);

        const nextBalance = target.availablePoints + grantedTotal;

        setLoyaltyUsers((prev) =>
          prev.map((u) => {
            if (u.userId !== target.userId) return u;
            let markedToday = false;
            const updatedWeek = u.weeklyCheckins.map((day) => {
              if (day.isToday || (!markedToday && !day.completed)) {
                markedToday = true;
                return { ...day, completed: true };
              }
              return day;
            });
            return {
              ...u,
              availablePoints: nextBalance,
              totalEarned: u.totalEarned + grantedTotal,
              earnedToday: u.earnedToday + grantedTotal,
              consecutiveDays: nextStreak,
              checkedInToday: true,
              lastCheckinDate: todayIso,
              weeklyCheckins: updatedWeek,
              lastTransaction:
                grantedBonus > 0
                  ? `+${grantedTotal} pts · Daily Check-in + ${requiredDays}-Day Bonus`
                  : `+${grantedBase} pts · Daily Check-in (Day ${nextStreak})`,
              lastTransactionDate: now,
            };
          })
        );

        const newTxs: LoyaltyTransaction[] = [];
        const afterBase = target.availablePoints + grantedBase;
        newTxs.push({
          id: `ltx_${Date.now()}_base`,
          userId: target.userId,
          userName: target.name,
          type: 'Check-in',
          direction: 'Earned',
          points: grantedBase,
          balanceAfter: afterBase,
          description: `Daily Check-in completed (Day ${nextStreak} streak)`,
          date: now,
          actor: 'User App',
        });

        if (grantedBonus > 0) {
          newTxs.unshift({
            id: `ltx_${Date.now()}_bonus`,
            userId: target.userId,
            userName: target.name,
            type: 'Consecutive Check-in',
            direction: 'Earned',
            points: grantedBonus,
            balanceAfter: nextBalance,
            description: `${requiredDays}-Day Consecutive Check-in Bonus`,
            date: now,
            actor: 'User App',
          });
        }

        setTransactions((prev) => [...newTxs, ...prev]);

        setTrendSeries((prev) =>
          prev.map((pt, idx) =>
            idx === prev.length - 1 ? { ...pt, earned: pt.earned + grantedTotal } : pt
          )
        );

        showToast(
          grantedBonus > 0
            ? `Checked in! +${grantedBase} pts + ${grantedBonus} streak bonus!`
            : `Checked in! +${grantedBase} ${pointsSettings.pointsName} earned.`
        );
        return {
          ok: true,
          awardedPoints: grantedBase,
          bonusAwarded: grantedBonus,
          newStreak: nextStreak,
        };
      },
      [pointsSettings, earningMethods, loyaltyUsers, activeLoyaltyUser, showToast]
    );

  const redeemUserReward: LoyaltyPrototypeContextValue['redeemUserReward'] =
    useCallback(
      (rewardId, userId) => {
        if (!pointsSettings.enabled) {
          return {
            ok: false,
            error: 'Loyalty System is currently paused by Platform Admin.',
          };
        }
        const reward = rewards.find((r) => r.id === rewardId);
        if (!reward || reward.status !== 'Approved') {
          return { ok: false, error: 'This reward is currently unavailable.' };
        }
        if (reward.availableQuantity <= 0) {
          return { ok: false, error: 'This reward is currently out of stock.' };
        }
        const target =
          loyaltyUsers.find((u) => u.userId === (userId || activeLoyaltyUser.userId)) ??
          activeLoyaltyUser;
        if (target.availablePoints < reward.requiredPoints) {
          const needed = reward.requiredPoints - target.availablePoints;
          return {
            ok: false,
            error: `Insufficient points. You need ${needed} more points to redeem this reward.`,
          };
        }

        const now = stampNow();
        const nextBalance = target.availablePoints - reward.requiredPoints;
        const code = generateVoucherCode(reward.merchantName);

        const voucher: LoyaltyVoucher = {
          id: `lv_${Date.now().toString(36)}`,
          voucherCode: code,
          qrPayload: `TOPGO:VOUCHER:${code}:${reward.id}`,
          rewardId: reward.id,
          rewardName: reward.name,
          merchantId: reward.merchantId,
          merchantName: reward.merchantName,
          userId: target.userId,
          userName: target.name,
          pointsUsed: reward.requiredPoints,
          originalPrice: reward.originalPrice,
          redemptionDate: now,
          expirationDate: reward.validUntil || addDaysIso(30),
          instructions:
            reward.howItWorks[2] ||
            `Present QR code or ${code} at ${reward.merchantName} before payment.`,
          applicableBranches: reward.applicableBranches,
          applicableBranch: reward.nearestBranch || reward.applicableBranches[0],
          status: 'Available',
        };

        setLoyaltyUsers((prev) =>
          prev.map((u) =>
            u.userId === target.userId
              ? {
                  ...u,
                  availablePoints: nextBalance,
                  totalRedeemed: u.totalRedeemed + reward.requiredPoints,
                  couponsCount: u.couponsCount + 1,
                  lastTransaction: `-${reward.requiredPoints} pts · Redeemed ${reward.name}`,
                  lastTransactionDate: now,
                }
              : u
          )
        );

        setRewards((prev) =>
          prev.map((r) =>
            r.id === reward.id
              ? { ...r, availableQuantity: Math.max(0, r.availableQuantity - 1) }
              : r
          )
        );

        setVouchers((prev) => [voucher, ...prev]);

        const tx: LoyaltyTransaction = {
          id: `ltx_${Date.now()}_redeem`,
          userId: target.userId,
          userName: target.name,
          type: 'Reward Redemption',
          direction: 'Redeemed',
          points: -reward.requiredPoints,
          balanceAfter: nextBalance,
          description: `Redeemed: ${reward.name} (${reward.merchantName})`,
          date: now,
          actor: 'User App',
        };
        setTransactions((prev) => [tx, ...prev]);

        setTrendSeries((prev) =>
          prev.map((pt, idx) =>
            idx === prev.length - 1
              ? { ...pt, redeemed: pt.redeemed + reward.requiredPoints }
              : pt
          )
        );

        showToast(`Reward redeemed! Voucher ${code} added to My Rewards.`);
        return { ok: true, voucher };
      },
      [pointsSettings.enabled, rewards, loyaltyUsers, activeLoyaltyUser, showToast]
    );

  const value = useMemo<LoyaltyPrototypeContextValue>(
    () => ({
      pointsSettings,
      earningMethods,
      membershipLevels,
      loyaltyUsers,
      transactions,
      rewards,
      vouchers,
      settlements,
      trendSeries,
      activeLoyaltyUser,
      getUserMembershipStatus,
      updatePointsSettings,
      updateEarningMethod,
      adjustUserPoints,
      saveMembershipLevel,
      toggleMembershipLevelStatus,
      moderateReward,
      markSettlementCompleted,
      saveMerchantReward,
      verifyVoucherCode,
      confirmVoucherRedemption,
      performUserCheckin,
      redeemUserReward,
    }),
    [
      pointsSettings,
      earningMethods,
      membershipLevels,
      loyaltyUsers,
      transactions,
      rewards,
      vouchers,
      settlements,
      trendSeries,
      activeLoyaltyUser,
      getUserMembershipStatus,
      updatePointsSettings,
      updateEarningMethod,
      adjustUserPoints,
      saveMembershipLevel,
      toggleMembershipLevelStatus,
      moderateReward,
      markSettlementCompleted,
      saveMerchantReward,
      verifyVoucherCode,
      confirmVoucherRedemption,
      performUserCheckin,
      redeemUserReward,
    ]
  );

  return (
    <LoyaltyPrototypeContext.Provider value={value}>
      {children}
    </LoyaltyPrototypeContext.Provider>
  );
};

export function useLoyaltyPrototype(): LoyaltyPrototypeContextValue {
  const ctx = useContext(LoyaltyPrototypeContext);
  if (!ctx) {
    throw new Error('useLoyaltyPrototype must be used within LoyaltyPrototypeProvider');
  }
  return ctx;
}
