import React, { useState } from 'react';
import {
  Award,
  Coins,
  Flame,
  Trophy,
  User,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { TopGoLogo } from '../shared/TopGoBrand';
import {
  BoostRankDialog,
  CampaignDetailScreen,
  CampaignHomeScreen,
  UserAppScreen,
} from './UserCampaignScreens';
import {
  CouponDetailScreen,
  HourlyScoreClaimScreen,
  InviteFriendScreen,
  LeaderboardScreen,
  RewardsCenterScreen,
  ScoreWalletScreen,
  UserProfileScreen,
  WaysToEarnScreen,
} from './UserCampaignSecondaryScreens';

const SCREEN_QUICK_LINKS: { id: UserAppScreen; label: string }[] = [
  { id: 'home', label: '1. Campaign Home' },
  { id: 'detail', label: '2. Campaign Detail' },
  { id: 'wallet', label: '3. Score Wallet' },
  { id: 'earn', label: '4. Ways to Earn Score' },
  { id: 'hourly', label: '5. Hourly Score Claim' },
  { id: 'invite', label: '6. Invite a Friend' },
  { id: 'leaderboard', label: '8. Leaderboard' },
  { id: 'rewards', label: '9. Rewards Center' },
  { id: 'coupon', label: '10. Coupon Detail' },
  { id: 'profile', label: '11. User Profile' },
];

export const UserCampaignApp: React.FC = () => {
  const { campaigns, coupons, currentUser } = useCampaignRewards();
  const [screen, setScreen] = useState<UserAppScreen>('home');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    campaigns[0]?.id ?? 'camp_coffee_week'
  );
  const [selectedCouponId, setSelectedCouponId] = useState<string>(
    coupons[0]?.id ?? 'cpn_1'
  );
  const [boostCampaignId, setBoostCampaignId] = useState<string | null>(null);

  const openCampaign = (id: string) => {
    setSelectedCampaignId(id);
    setScreen('detail');
  };

  const openLeaderboard = (id: string) => {
    setSelectedCampaignId(id);
    setScreen('leaderboard');
  };

  const openCoupon = (id: string) => {
    setSelectedCouponId(id);
    setScreen('coupon');
  };

  const activeBottomTab: UserAppScreen =
    screen === 'detail'
      ? 'home'
      : screen === 'hourly' || screen === 'invite' || screen === 'wallet'
      ? 'earn'
      : screen === 'coupon'
      ? 'rewards'
      : screen;

  const bottomTabs: { id: UserAppScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Campaigns', icon: <Flame className="w-5 h-5" /> },
    { id: 'earn', label: 'Earn', icon: <Coins className="w-5 h-5" /> },
    { id: 'leaderboard', label: 'Ranks', icon: <Trophy className="w-5 h-5" /> },
    { id: 'rewards', label: 'Rewards', icon: <Award className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
  ];

  const screenTitleMap: Record<UserAppScreen, string> = {
    home: 'Campaigns',
    detail: 'Campaign Detail',
    wallet: 'Score Wallet',
    earn: 'Ways to Earn Score',
    hourly: 'Hourly Score Claim',
    invite: 'Invite a Friend',
    leaderboard: 'Leaderboard',
    rewards: 'Rewards Center',
    coupon: 'Coupon Detail',
    profile: 'Profile',
  };

  return (
    <div className="min-h-[calc(100vh-44px)] bg-slate-100/80 py-0 sm:py-6 px-0 sm:px-6 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6">
      {/* Desktop Screen Directory for Product Review */}
      <aside className="hidden lg:block w-64 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shrink-0 sticky top-6">
        <div>
          <p className="text-xs font-bold text-slate-900">Mobile Screen Directory</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Reference frame: 390 × 844 px
          </p>
        </div>

        <div className="space-y-1">
          {SCREEN_QUICK_LINKS.map((item) => {
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setBoostCampaignId(selectedCampaignId)}
            className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-orange-700 bg-orange-50 hover:bg-orange-100 transition-colors cursor-pointer"
          >
            7. Boost Rank Dialog
          </button>
        </div>
      </aside>

      {/* Mobile Phone Canvas (390 x 844 reference) */}
      <div className="w-full sm:w-[390px] sm:h-[844px] min-h-[calc(100vh-44px)] sm:min-h-0 bg-slate-50 sm:rounded-[32px] sm:border sm:border-slate-300 sm:shadow-xl flex flex-col overflow-hidden relative">
        {/* Compact Sticky Mobile Top Bar (<= 52px) */}
        <header className="h-[52px] bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 z-20">
          {screen === 'home' ? (
            <TopGoLogo variant="orange" compact />
          ) : (
            <span className="font-display font-bold text-sm text-slate-900 truncate">
              {screenTitleMap[screen]}
            </span>
          )}
          <button
            type="button"
            onClick={() => setScreen('wallet')}
            className="min-h-[36px] px-2.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-mono font-bold tabular-nums inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{currentUser.availableScore}</span>
          </button>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex-1 overflow-y-auto px-4 pt-4">
          {screen === 'home' && (
            <CampaignHomeScreen
              onOpenCampaign={openCampaign}
              onOpenBoost={(id) => setBoostCampaignId(id)}
              onNavigate={setScreen}
            />
          )}
          {screen === 'detail' && (
            <CampaignDetailScreen
              campaignId={selectedCampaignId}
              onBack={() => setScreen('home')}
              onOpenBoost={(id) => setBoostCampaignId(id)}
              onOpenLeaderboard={openLeaderboard}
            />
          )}
          {screen === 'wallet' && <ScoreWalletScreen onNavigate={setScreen} />}
          {screen === 'earn' && <WaysToEarnScreen onNavigate={setScreen} />}
          {screen === 'hourly' && <HourlyScoreClaimScreen />}
          {screen === 'invite' && <InviteFriendScreen />}
          {screen === 'leaderboard' && (
            <LeaderboardScreen
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              onOpenBoost={(id) => setBoostCampaignId(id)}
            />
          )}
          {screen === 'rewards' && <RewardsCenterScreen onOpenCoupon={openCoupon} />}
          {screen === 'coupon' && (
            <CouponDetailScreen
              couponId={selectedCouponId}
              onBack={() => setScreen('rewards')}
            />
          )}
          {screen === 'profile' && <UserProfileScreen onNavigate={setScreen} />}
        </main>

        {/* Fixed Bottom Navigation (60px) */}
        <nav
          aria-label="TopGo User App bottom navigation"
          className="h-[60px] bg-white border-t border-slate-200 grid grid-cols-5 items-center shrink-0 z-20"
        >
          {bottomTabs.map((tab) => {
            const active = activeBottomTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScreen(tab.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-orange-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Boost Rank Modal / Sheet */}
      <BoostRankDialog
        campaignId={boostCampaignId}
        onClose={() => setBoostCampaignId(null)}
      />
    </div>
  );
};
