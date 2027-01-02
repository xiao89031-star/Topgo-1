import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Flame,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  Menu,
  MessageSquareText,
  QrCode,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  Ticket,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { StatusLabel, TopGoLogo } from '../shared/TopGoBrand';
import {
  MerchantCampaignModules,
  MerchantCampaignSectionId,
} from '../campaign-merchant/MerchantCampaignModules';
import { MerchantAssetsFinance } from './MerchantAssetsFinance';
import {
  MerchantLoyaltyPrototype,
  MerchantLoyaltySection,
} from './MerchantLoyaltyPrototype';
import { MerchantMenuPrototype } from './MerchantMenuPrototype';
import { MerchantOperations } from './MerchantOperations';
import { MerchantOverview } from './MerchantOverview';
import { MerchantPhase5Pages, MerchantPhase5Section } from './MerchantPhase5Pages';
import { MerchantProfile } from './MerchantProfile';
import {
  canMerchantRoleViewMenu,
  loadSavedMerchantRoles,
} from '../../data/merchantMenus';
import { getShareAccessFromUrl } from '../../utils/shareAccess';

type MerchantTab =
  | 'overview'
  | 'profile'
  | 'menu'
  | 'orders'
  | 'deals'
  | 'loyalty_dashboard'
  | 'loyalty_my_rewards'
  | 'loyalty_redemptions'
  | 'bookings'
  | 'customer_requests'
  | 'checkin_verification'
  | 'reviews'
  | 'photos'
  | 'vouchers'
  | 'reports'
  | 'finance'
  | 'settings'
  | MerchantCampaignSectionId;

interface MerchantNavItem {
  id: MerchantTab;
  label: string;
  icon: React.ReactNode;
}

const MERCHANT_NAV_ITEMS: MerchantNavItem[] = [
  { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'profile', label: 'Shop Profile', icon: <Store className="w-4 h-4" /> },
  { id: 'menu', label: 'Product & Service Management', icon: <UtensilsCrossed className="w-4 h-4" /> },
  { id: 'orders', label: 'Order Management', icon: <ShoppingBag className="w-4 h-4" /> },
  { id: 'bookings', label: 'Booking Management', icon: <CalendarCheck className="w-4 h-4" /> },
  { id: 'customer_requests', label: 'Customer Requests', icon: <Inbox className="w-4 h-4" /> },
  { id: 'checkin_verification', label: 'Check-in Code Verification', icon: <QrCode className="w-4 h-4" /> },
  { id: 'deals', label: 'Deals & Promotions', icon: <Tag className="w-4 h-4" /> },
  { id: 'reviews', label: 'Review Management', icon: <MessageSquareText className="w-4 h-4" /> },
  { id: 'photos', label: 'Photos Management', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'vouchers', label: 'Shop Vouchers', icon: <Ticket className="w-4 h-4" /> },
  { id: 'reports', label: 'Business Reports', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'finance', label: 'Finance / Wallet', icon: <Wallet className="w-4 h-4" /> },
  { id: 'settings', label: 'Account Settings', icon: <Settings className="w-4 h-4" /> },
];

const MERCHANT_LOYALTY_SUBITEMS: { id: MerchantLoyaltySection; label: string }[] = [
  { id: 'loyalty_dashboard', label: 'Rewards Dashboard' },
  { id: 'loyalty_my_rewards', label: 'My Rewards' },
  { id: 'loyalty_redemptions', label: 'Redemption Management' },
];

const MERCHANT_CAMPAIGN_SUBITEMS: { id: MerchantCampaignSectionId; label: string }[] = [
  { id: 'camp_dashboard', label: 'Campaign Dashboard' },
  { id: 'camp_my_campaigns', label: 'My Campaigns' },
  { id: 'camp_create', label: 'Create Campaign' },
  { id: 'camp_store_settings', label: 'Store Settings' },
];

const MERCHANT_REWARD_SUBITEMS: { id: MerchantCampaignSectionId; label: string }[] = [
  { id: 'camp_redemption', label: 'Coupon Redemption' },
];

const MERCHANT_VOTE_SUBITEMS: { id: MerchantCampaignSectionId; label: string }[] = [
  { id: 'camp_winners', label: 'Vote Results & Winners' },
];

export const MerchantShell: React.FC = () => {
  const { state, activeMerchantId, setActiveSystem, showToast } = useTopGo();
  const [activeTab, setActiveTab] = useState<MerchantTab>('overview');
  const [loyaltyExpanded, setLoyaltyExpanded] = useState(true);
  const [campaignExpanded, setCampaignExpanded] = useState(true);
  const [rewardsExpanded, setRewardsExpanded] = useState(true);
  const [voteExpanded, setVoteExpanded] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const merchant =
    state.merchants.find((m) => m.id === activeMerchantId) || state.merchants[0];

  const shareAccess = useMemo(() => getShareAccessFromUrl(), []);
  const isMerchantRoleLocked =
    shareAccess.locked &&
    shareAccess.system === 'merchant' &&
    Boolean(shareAccess.roleId || shareAccess.assignedMerchantMenus !== undefined);

  const effectiveMerchantRole = useMemo(() => {
    if (!isMerchantRoleLocked) return undefined;
    const saved = loadSavedMerchantRoles();
    if (shareAccess.assignedMerchantMenus !== undefined) {
      return {
        id: shareAccess.roleId || 'mrole_shared',
        name:
          shareAccess.roleName ||
          saved.find((r) => r.id === shareAccess.roleId)?.name ||
          'Assigned Access',
        visibleMenus: shareAccess.assignedMerchantMenus,
      };
    }
    if (shareAccess.roleId) {
      const matched = saved.find((r) => r.id === shareAccess.roleId);
      if (matched) return matched;
      return {
        id: shareAccess.roleId,
        name: shareAccess.roleName || 'Assigned Access',
        visibleMenus: ['overview'],
      };
    }
    return undefined;
  }, [isMerchantRoleLocked, shareAccess]);

  const canView = (menuId: string) => canMerchantRoleViewMenu(effectiveMerchantRole, menuId);

  const allowedTopNav = MERCHANT_NAV_ITEMS.filter((i) => canView(i.id));
  const allowedLoyaltySubitems = MERCHANT_LOYALTY_SUBITEMS.filter((s) => canView(s.id));
  const allowedCampaignSubitems = MERCHANT_CAMPAIGN_SUBITEMS.filter((s) => canView(s.id));
  const allowedRewardSubitems = MERCHANT_REWARD_SUBITEMS.filter((s) => canView(s.id));
  const allowedVoteSubitems = MERCHANT_VOTE_SUBITEMS.filter((s) => canView(s.id));
  const allowedBottomNav: MerchantNavItem[] = [];

  const firstAllowedTab: MerchantTab =
    allowedTopNav[0]?.id ??
    allowedLoyaltySubitems[0]?.id ??
    allowedCampaignSubitems[0]?.id ??
    allowedRewardSubitems[0]?.id ??
    allowedVoteSubitems[0]?.id ??
    allowedBottomNav[0]?.id ??
    'overview';

  const hasAnyAllowedMenu =
    allowedTopNav.length > 0 ||
    allowedLoyaltySubitems.length > 0 ||
    allowedCampaignSubitems.length > 0 ||
    allowedRewardSubitems.length > 0 ||
    allowedVoteSubitems.length > 0 ||
    allowedBottomNav.length > 0;

  const isActiveTabAllowed = canView(activeTab);

  useEffect(() => {
    if (!isActiveTabAllowed && hasAnyAllowedMenu) {
      setActiveTab(firstAllowedTab);
    }
  }, [isActiveTabAllowed, hasAnyAllowedMenu, firstAllowedTab]);

  if (!merchant) {
    return (
      <div className="min-h-[calc(100vh-44px)] bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center max-w-md">
          <p className="text-sm font-semibold text-slate-900">No merchant store available</p>
          <p className="text-xs text-slate-500 mt-1">
            Add or activate a merchant store in Platform CMS to open Merchant CMS.
          </p>
        </div>
      </div>
    );
  }

  const pendingBookingCount = state.bookings.filter(
    (b) => b.merchantId === merchant.id && b.status === 'pending'
  ).length;

  const unrepliedReviewCount = state.reviews.filter(
    (r) => r.merchantId === merchant.id && r.status === 'approved' && !r.merchantReply
  ).length;

  const activeNavLabel =
    MERCHANT_NAV_ITEMS.find((n) => n.id === activeTab)?.label ||
    MERCHANT_LOYALTY_SUBITEMS.find((n) => n.id === activeTab)?.label ||
    MERCHANT_CAMPAIGN_SUBITEMS.find((n) => n.id === activeTab)?.label ||
    MERCHANT_REWARD_SUBITEMS.find((n) => n.id === activeTab)?.label ||
    MERCHANT_VOTE_SUBITEMS.find((n) => n.id === activeTab)?.label ||
    'Overview';

  const handleNavigate = (tab: string) => {
    const validMain = MERCHANT_NAV_ITEMS.some((item) => item.id === tab);
    const validLoyalty = MERCHANT_LOYALTY_SUBITEMS.some((item) => item.id === tab);
    const validCampaign = MERCHANT_CAMPAIGN_SUBITEMS.some((item) => item.id === tab);
    const validReward = MERCHANT_REWARD_SUBITEMS.some((item) => item.id === tab);
    const validVote = MERCHANT_VOTE_SUBITEMS.some((item) => item.id === tab);
    if ((validMain || validLoyalty || validCampaign || validReward || validVote) && canView(tab)) {
      setActiveTab(tab as MerchantTab);
      if (validLoyalty) setLoyaltyExpanded(true);
      if (validCampaign) setCampaignExpanded(true);
      if (validReward) setRewardsExpanded(true);
      if (validVote) setVoteExpanded(true);
      setMobileMenuOpen(false);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 h-14 border-b border-slate-200 flex items-center justify-between shrink-0">
        <TopGoLogo variant="orange" subtitle="Merchant Store CMS" compact />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close merchant sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Store identity summary */}
      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Managing Store
        </p>
        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">{merchant.name}</p>
        <div className="flex items-center justify-between gap-2 mt-1.5">
          <span className="text-xs text-slate-500 truncate">{merchant.district}</span>
          <StatusLabel status={merchant.status} />
        </div>
      </div>

      <nav
        aria-label="Merchant CMS sidebar"
        className="flex-1 overflow-y-auto p-3 space-y-0.5"
      >
        {allowedTopNav.length > 0 && (
          <div className="px-3 pt-1 pb-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Store Management</p>
          </div>
        )}
        {allowedTopNav.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
            </button>
          );
        })}

        {/* Loyalty & Rewards Module */}
        {allowedLoyaltySubitems.length > 0 && (
        <div className="pt-0.5">
          <button
            type="button"
            aria-expanded={loyaltyExpanded}
            onClick={() => setLoyaltyExpanded((v) => !v)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab.startsWith('loyalty_')
                ? 'text-orange-700 bg-orange-50/60'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Award className="w-4 h-4" />
              <span className="truncate">Loyalty Management</span>
            </span>
            {loyaltyExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            )}
          </button>

          {loyaltyExpanded && (
            <div className="mt-0.5 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
              {allowedLoyaltySubitems.map((sub) => {
                const isActive = activeTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleNavigate(sub.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-orange-500 text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* Campaigns & Rewards Module */}
        {allowedCampaignSubitems.length > 0 && (
        <div className="pt-0.5">
          <button
            type="button"
            aria-expanded={campaignExpanded}
            onClick={() => setCampaignExpanded((v) => !v)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              MERCHANT_CAMPAIGN_SUBITEMS.some((item) => item.id === activeTab)
                ? 'text-orange-700 bg-orange-50/60'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Flame className="w-4 h-4" />
              <span className="truncate">Campaign Center</span>
            </span>
            {campaignExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            )}
          </button>

          {campaignExpanded && (
            <div className="mt-0.5 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
              {allowedCampaignSubitems.map((sub) => {
                const isActive = activeTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleNavigate(sub.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-orange-500 text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}


        {/* Rewards & Coupons — existing coupon redemption workflow */}
        {allowedRewardSubitems.length > 0 && (
          <div className="pt-0.5">
            <button
              type="button"
              aria-expanded={rewardsExpanded}
              onClick={() => setRewardsExpanded((v) => !v)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'camp_redemption'
                  ? 'text-orange-700 bg-orange-50/60'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Ticket className="w-4 h-4" />
                <span className="truncate">Rewards &amp; Coupons</span>
              </span>
              {rewardsExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              )}
            </button>
            {rewardsExpanded && (
              <div className="mt-0.5 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
                {allowedRewardSubitems.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleNavigate(sub.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === sub.id
                        ? 'bg-orange-500 text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Vote results reuse the existing winners and rewards view */}
        {allowedVoteSubitems.length > 0 && (
          <div className="pt-0.5">
            <button
              type="button"
              aria-expanded={voteExpanded}
              onClick={() => setVoteExpanded((v) => !v)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'camp_winners'
                  ? 'text-orange-700 bg-orange-50/60'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Award className="w-4 h-4" />
                <span className="truncate">Vote Results &amp; Winners</span>
              </span>
              {voteExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              )}
            </button>
            {voteExpanded && (
              <div className="mt-0.5 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
                {allowedVoteSubitems.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleNavigate(sub.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === sub.id
                        ? 'bg-orange-500 text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {allowedBottomNav.map((item) => {
          const isActive = activeTab === item.id;
          const badgeCount =
            item.id === 'bookings'
              ? pendingBookingCount
              : item.id === 'reviews'
              ? unrepliedReviewCount
              : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {!shareAccess.locked && (
        <div className="p-3 border-t border-slate-200 bg-slate-50/50">
          <button
            type="button"
            onClick={() => {
              setActiveSystem('user');
              showToast(`Viewing live User App — check ${merchant.name} updates`);
            }}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-orange-600" />
            <span>View Live in User App</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`${
        shareAccess.locked ? 'min-h-screen' : 'min-h-[calc(100vh-44px)]'
      } bg-slate-100/75 flex`}
    >
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:block w-64 shrink-0 sticky top-0 ${
          shareAccess.locked ? 'h-screen' : 'h-[calc(100vh-44px)]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/45">
          <div className="w-72 h-full">{sidebarContent}</div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Merchant CMS menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 truncate">
              Merchant CMS / {merchant.name} / {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-500">
              {isMerchantRoleLocked && effectiveMerchantRole?.name ? (
                <>
                  <strong className="text-slate-700 font-semibold">
                    {effectiveMerchantRole.name}
                  </strong>
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                </>
              ) : (
                'Store ID: '
              )}
              <span className="font-mono text-slate-700">{merchant.id}</span>
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-500 text-white font-display font-bold text-xs flex items-center justify-center">
              {merchant.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!isActiveTabAllowed ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center max-w-lg mx-auto mt-8 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-slate-900 text-lg">
                No Access
              </h2>
              <p className="text-xs text-slate-500">
                This Merchant CMS link ({effectiveMerchantRole?.name || 'Assigned Access'}) does not include access to this menu.
              </p>
              {hasAnyAllowedMenu && (
                <button
                  type="button"
                  onClick={() => handleNavigate(firstAllowedTab)}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Go to Allowed Menu
                </button>
              )}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <MerchantOverview merchant={merchant} onNavigate={handleNavigate} />
              )}

              {activeTab === 'profile' && <MerchantProfile merchant={merchant} />}

              {activeTab === 'menu' && <MerchantMenuPrototype merchant={merchant} />}

              {activeTab.startsWith('loyalty_') && (
                <MerchantLoyaltyPrototype
                  merchant={merchant}
                  section={activeTab as MerchantLoyaltySection}
                  onNavigate={handleNavigate}
                />
              )}

              {activeTab.startsWith('camp_') && (
                <MerchantCampaignModules
                  section={activeTab as MerchantCampaignSectionId}
                  onNavigate={handleNavigate}
                />
              )}

              {(activeTab === 'orders' ||
                activeTab === 'customer_requests' ||
                activeTab === 'checkin_verification' ||
                activeTab === 'reports') && (
                <MerchantPhase5Pages
                  merchant={merchant}
                  section={activeTab as MerchantPhase5Section}
                />
              )}

              {(activeTab === 'deals' ||
                activeTab === 'bookings' ||
                activeTab === 'reviews') && (
                <MerchantOperations merchant={merchant} section={activeTab} />
              )}

              {(activeTab === 'photos' ||
                activeTab === 'vouchers' ||
                activeTab === 'finance' ||
                activeTab === 'settings') && (
                <MerchantAssetsFinance merchant={merchant} section={activeTab} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
