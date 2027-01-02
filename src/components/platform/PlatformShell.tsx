import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Flame,
  Gift,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  Megaphone,
  Menu,
  MessageSquareText,
  Package,
  ReceiptText,
  Scale,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Store,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { BusinessVerticalManagementPage } from './phase1/BusinessVerticalManagementPage';
import { MerchantShopConfigPage } from './phase1/MerchantShopConfigPage';
import { ProductAttributesManagementPage } from './phase1/ProductAttributesManagementPage';
import { ProductCategoryManagementPage } from './phase1/ProductCategoryManagementPage';
import { ShopCategoryManagementPage } from './phase1/ShopCategoryManagementPage';
import { InventoryManagementPage } from './phase2/InventoryManagementPage';
import { PricingManagementPage } from './phase2/PricingManagementPage';
import { ProductManagementPage } from './phase2/ProductManagementPage';
import { ProductOptionsAddonsPage } from './phase2/ProductOptionsAddonsPage';
import { ProductTypesPage } from './phase2/ProductTypesPage';
import { ProductVariantsPage } from './phase2/ProductVariantsPage';
import { DrinksRulesPage, FoodRulesPage } from './phase3/FoodDrinksRulesPages';
import { HotelRulesPage, MallRulesPage } from './phase3/HotelMallRulesPages';
import { SharedBusinessPoliciesPage } from './phase3/SharedBusinessPoliciesPage';
import {
  SpaRulesPage,
  SportsRulesPage,
  ToursRulesPage,
} from './phase3/ToursSportsSpaRulesPages';
import { VerticalOverviewDashboard } from './phase3/VerticalOverviewDashboard';
import { BookingManagementPage } from './phase4/BookingManagementPage';
import { CancellationManagementPage } from './phase4/CancellationManagementPage';
import { MerchantSettlementPage } from './phase4/MerchantSettlementPage';
import { OrderManagementPage } from './phase4/OrderManagementPage';
import { PaymentManagementPage } from './phase4/PaymentManagementPage';
import { Phase4DeepLink } from './phase4/Phase4SharedUi';
import { RefundManagementPage } from './phase4/RefundManagementPage';
import { TransactionDashboardPage } from './phase4/TransactionDashboardPage';
import { useTopGo } from '../../context/TopGoContext';
import { canRoleViewMenu } from '../../data/platformMenus';
import { TopGoLogo } from '../shared/TopGoBrand';
import { AllCampaignsPage } from './AllCampaignsPage';
import { CouponManagementPage } from './CouponManagementPage';
import { PlatformAnalytics } from './PlatformAnalytics';
import { PlatformCategoryArchitecture } from './PlatformCategoryArchitecture';
import { PlatformCheckinManagement } from './PlatformCheckinManagement';
import { PlatformCommunity } from './PlatformCommunity';
import { PlatformContentReviews } from './PlatformContentReviews';
import { PlatformCoreModules } from './PlatformCoreModules';
import { PlatformHomepage } from './PlatformHomepage';
import { PlatformHomepageBuilder } from './PlatformHomepageBuilder';
import {
  PlatformLoyaltyPrototype,
  PlatformLoyaltySection,
} from './PlatformLoyaltyPrototype';
import { PlatformOverview } from './PlatformOverview';
import { PlatformPublishingHistory } from './PlatformPublishingHistory';
import { PlatformReportManagement } from './PlatformReportManagement';
import { PlatformSectionLibrary } from './PlatformSectionLibrary';
import { PlatformShopConfig } from './PlatformShopConfig';
import {
  PlatformCampaignModules,
  PlatformCampaignSectionId,
} from '../campaign-platform/PlatformCampaignModules';
import { RolePermission } from '../../types/topgo';
import { getShareAccessFromUrl } from '../../utils/shareAccess';

interface NavGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  children?: { id: string; label: string }[];
}

const SIDEBAR_GROUPS: NavGroup[] = [
  { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'merchants', label: 'Merchants', icon: <Store className="w-4 h-4" /> },
  { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
  { id: 'deals', label: 'Group Deals', icon: <Tag className="w-4 h-4" /> },
  {
    id: 'loyalty_management',
    label: 'Loyalty Management',
    icon: <Award className="w-4 h-4" />,
    children: [
      { id: 'loyalty_dashboard', label: 'Loyalty Dashboard' },
      { id: 'loyalty_earning', label: 'Earn Points Settings' },
      { id: 'loyalty_ledger', label: 'Points Ledger' },
      { id: 'loyalty_membership', label: 'Membership Management' },
      { id: 'loyalty_rewards', label: 'Loyalty Rewards' },
    ],
  },
  {
    id: 'campaign_management',
    label: 'Campaign Center',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    id: 'coupon_management',
    label: 'Rewards & Coupons',
    icon: <Ticket className="w-4 h-4" />,
  },
  {
    id: 'platform_configuration',
    label: 'Platform Configuration',
    icon: <Layers className="w-4 h-4" />,
    children: [
      { id: 'phase1_verticals', label: 'Business Vertical Management' },
      { id: 'phase1_shop_categories', label: 'Shop Category Management' },
      { id: 'phase1_product_categories', label: 'Product Category Management' },
      { id: 'phase1_product_attributes', label: 'Product Attributes Management' },
      { id: 'phase1_merchant_shop_config', label: 'Merchant & Shop Configuration' },
    ],
  },
  {
    id: 'product_catalog',
    label: 'Product & Service Catalog',
    icon: <Package className="w-4 h-4" />,
    children: [
      { id: 'phase2_products', label: 'Product Management' },
      { id: 'phase2_product_types', label: 'Product Types' },
      { id: 'phase2_variants', label: 'Product Variants' },
      { id: 'phase2_options', label: 'Options & Add-ons' },
      { id: 'phase2_pricing', label: 'Pricing Management' },
      { id: 'phase2_inventory', label: 'Inventory Management' },
    ],
  },
  {
    id: 'business_rules',
    label: 'Business Rules',
    icon: <Scale className="w-4 h-4" />,
    children: [
      { id: 'phase3_overview', label: 'Vertical Overview' },
      { id: 'phase3_food', label: 'Food Rules' },
      { id: 'phase3_drinks', label: 'Drinks Rules' },
      { id: 'phase3_hotel', label: 'Hotel Rules' },
      { id: 'phase3_mall', label: 'Mall Rules' },
      { id: 'phase3_tours', label: 'Tours Rules' },
      { id: 'phase3_sports', label: 'Sports Rules' },
      { id: 'phase3_spa', label: 'SPA Rules' },
      { id: 'phase3_policies', label: 'Shared Business Policies' },
    ],
  },
  {
    id: 'transaction_mgmt',
    label: 'Transaction Management',
    icon: <ReceiptText className="w-4 h-4" />,
    children: [
      { id: 'phase4_dashboard', label: 'Transaction Dashboard' },
      { id: 'phase4_orders', label: 'Order Management' },
      { id: 'phase4_bookings', label: 'Booking Management' },
      { id: 'phase4_payments', label: 'Payment Management' },
      { id: 'phase4_cancellations', label: 'Cancellation Management' },
      { id: 'phase4_refunds', label: 'Refund Management' },
      { id: 'phase4_settlements', label: 'Merchant Settlement' },
      { id: 'checkin_mgmt', label: 'Check-in Code Management' },
    ],
  },
  {
    id: 'shop_config',
    label: 'Configuration',
    icon: <SlidersHorizontal className="w-4 h-4" />,
    children: [
      { id: 'config_categories', label: 'Shop Categories' },
      { id: 'prod_categories', label: 'Product Categories' },
      { id: 'menu_categories', label: 'Menu Categories' },
      { id: 'config_filters', label: 'Search & Filter Management' },
      { id: 'config_tags', label: 'Tags Management' },
      { id: 'config_payments', label: 'Payment Methods' },
      { id: 'config_sorting', label: 'Sorting Management' },
    ],
  },
  {
    id: 'homepage_mgmt',
    label: 'Homepage Management',
    icon: <LayoutTemplate className="w-4 h-4" />,
    children: [
      { id: 'home_banners', label: 'Banner Management' },
      { id: 'home_categories', label: 'Homepage Categories' },
      { id: 'home_featured', label: 'Featured Shops' },
      { id: 'home_recommendations', label: 'Recommendation Settings' },
      { id: 'home_builder', label: 'Homepage Builder' },
      { id: 'home_section_library', label: 'Section Library' },
      { id: 'home_publishing_history', label: 'Publishing History' },
    ],
  },
  {
    id: 'content_reviews',
    label: 'Content & Reviews',
    icon: <MessageSquareText className="w-4 h-4" />,
    children: [
      { id: 'content_audit', label: 'Content Audit' },
      { id: 'content_reviews', label: 'Review Management' },
      { id: 'content_review_tags', label: 'Review Tags' },
      { id: 'content_ai_summary', label: 'AI Review Summary' },
    ],
  },
  {
    id: 'content_moderation',
    label: 'Feed Content Moderation',
    icon: <ShieldAlert className="w-4 h-4" />,
    children: [
      { id: 'community_mgmt', label: 'Community Management' },
      { id: 'moderation_dashboard', label: 'Moderation Dashboard' },
      { id: 'moderation_reports', label: 'Report Management' },
      { id: 'moderation_settings', label: 'Report Settings' },
    ],
  },
  { id: 'analytics_reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'bookings', label: 'Booking Management', icon: <CalendarCheck className="w-4 h-4" /> },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: <Megaphone className="w-4 h-4" />,
    children: [
      { id: 'mkt_promotions', label: 'Promotions' },
      { id: 'mkt_vouchers', label: 'Vouchers' },
      { id: 'mkt_campaigns', label: 'Campaigns' },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: <DollarSign className="w-4 h-4" />,
    children: [
      { id: 'finance_transactions', label: 'Transactions' },
      { id: 'finance_settlements', label: 'Settlements' },
      { id: 'finance_commission', label: 'Commission' },
      { id: 'finance_refunds', label: 'Refunds' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: <Settings className="w-4 h-4" />,
    children: [
      { id: 'settings_general', label: 'General Settings' },
      { id: 'settings_languages', label: 'Language Management' },
      { id: 'settings_locations', label: 'Location Management' },
      { id: 'settings_admins', label: 'Admin Accounts' },
      { id: 'settings_roles', label: 'Roles & Permissions' },
      { id: 'settings_notifications', label: 'Notification Settings' },
      { id: 'settings_system', label: 'System Configuration' },
      { id: 'settings_audit', label: 'Audit Logs' },
    ],
  },
];

export const PlatformShell: React.FC = () => {
  const { state } = useTopGo();
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [lastCmsSection, setLastCmsSection] = useState<string>('home_banners');
  const [phase4DeepLinkId, setPhase4DeepLinkId] = useState<string | undefined>(undefined);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    loyalty_management: true,
    platform_configuration: true,
    product_catalog: true,
    business_rules: true,
    transaction_mgmt: true,
    shop_config: true,
    homepage_mgmt: true,
    content_reviews: false,
    content_moderation: true,
    marketing: false,
    finance: false,
    settings: false,
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewRoleId, setPreviewRoleId] = useState<string | null>(null);

  const shareAccess = useMemo(() => getShareAccessFromUrl(), []);
  const isRoleLocked =
    shareAccess.locked &&
    Boolean(shareAccess.roleId || shareAccess.assignedMenus !== undefined);

  const effectiveRole: RolePermission | undefined = useMemo(() => {
    if (isRoleLocked) {
      if (shareAccess.assignedMenus !== undefined) {
        return {
          id: shareAccess.roleId || 'role_shared',
          name:
            shareAccess.roleName ||
            state.roles.find((r) => r.id === shareAccess.roleId)?.name ||
            'Assigned Access',
          description: 'Assigned menu access via share link',
          permissions: ['dashboard.read'],
          visibleMenus: shareAccess.assignedMenus,
        };
      }
      if (shareAccess.roleId) {
        return (
          state.roles.find((r) => r.id === shareAccess.roleId) ??
          state.roles.find((r) => r.id === 'role_viewer')
        );
      }
    }
    const effectiveRoleId = previewRoleId ?? 'role_super';
    return (
      state.roles.find((r) => r.id === effectiveRoleId) ??
      state.roles.find((r) => r.id === 'role_super')
    );
  }, [isRoleLocked, shareAccess, previewRoleId, state.roles]);

  const visibleSidebarGroups = SIDEBAR_GROUPS.map((group) => {
    if (!group.children) {
      return canRoleViewMenu(effectiveRole, group.id) ? group : null;
    }
    const allowedChildren = group.children.filter((child) =>
      canRoleViewMenu(effectiveRole, child.id)
    );
    if (allowedChildren.length === 0) return null;
    return { ...group, children: allowedChildren };
  }).filter(Boolean) as NavGroup[];

  const isCurrentSectionAllowed = canRoleViewMenu(effectiveRole, activeSection);

  const firstAllowedSectionId = (() => {
    for (const g of visibleSidebarGroups) {
      if (!g.children) return g.id;
      if (g.children.length > 0) return g.children[0].id;
    }
    return 'overview';
  })();

  useEffect(() => {
    if (!isCurrentSectionAllowed && visibleSidebarGroups.length > 0) {
      setActiveSection(firstAllowedSectionId);
    }
  }, [isCurrentSectionAllowed, firstAllowedSectionId, visibleSidebarGroups.length]);

  const navigateTo = (id: string) => {
    const resolvedId =
      id === 'products'
        ? 'phase2_products'
        : id === 'community'
        ? 'community_mgmt'
        : id === 'finance'
        ? 'finance_transactions'
        : id;
    if (activeSection !== 'home_builder' && resolvedId === 'home_builder') {
      setLastCmsSection(activeSection);
    }
    setPhase4DeepLinkId(undefined);
    setActiveSection(resolvedId);
    setMobileMenuOpen(false);
    // Auto-expand parent group if navigating programmatically
    const parent = SIDEBAR_GROUPS.find((g) => g.children?.some((c) => c.id === resolvedId));
    if (parent) {
      setExpandedGroups((prev) => ({ ...prev, [parent.id]: true }));
    }
  };

  const handlePhase4DeepLink = (target: Phase4DeepLink) => {
    setPhase4DeepLinkId(target.entityId);
    setActiveSection(target.section);
    setMobileMenuOpen(false);
    setExpandedGroups((prev) => ({ ...prev, transaction_mgmt: true }));
  };

  const getBreadcrumb = (): string => {
    for (const group of SIDEBAR_GROUPS) {
      if (group.id === activeSection) return `Platform CMS / ${group.label}`;
      const child = group.children?.find((c) => c.id === activeSection);
      if (child) return `Platform CMS / ${group.label} / ${child.label}`;
    }
    return 'Platform CMS';
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 h-14 border-b border-slate-200 flex items-center justify-between shrink-0">
        <TopGoLogo variant="orange" subtitle="Platform Admin CMS" compact />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close admin sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav
        aria-label="Platform CMS sidebar"
        className="flex-1 overflow-y-auto p-3 space-y-0.5"
      >
        {visibleSidebarGroups.map((group) => {
          if (!group.children) {
            const active = activeSection === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => navigateTo(group.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {group.icon}
                <span className="truncate">{group.label}</span>
              </button>
            );
          }

          const isExpanded = Boolean(expandedGroups[group.id]);
          const hasActiveChild = group.children.some((c) => c.id === activeSection);

          return (
            <div key={group.id} className="pt-0.5">
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() =>
                  setExpandedGroups((prev) => ({
                    ...prev,
                    [group.id]: !prev[group.id],
                  }))
                }
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  hasActiveChild
                    ? 'text-orange-700 bg-orange-50/50'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {group.icon}
                  <span className="truncate">{group.label}</span>
                </span>
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                )}
              </button>

              {isExpanded && (
                <div className="mt-0.5 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
                  {group.children.map((child) => {
                    const active = activeSection === child.id;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => navigateTo(child.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-orange-500 text-white font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {child.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  if (activeSection === 'home_builder' && isCurrentSectionAllowed) {
    return (
      <PlatformHomepageBuilder
        onExitBuilder={() => navigateTo(lastCmsSection || 'home_banners')}
      />
    );
  }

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
              aria-label="Open Platform CMS menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 truncate">
              {getBreadcrumb()}
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {(() => {
              const superAdmin =
                state.adminAccounts.find((a) => a.id === 'adm_1') ??
                state.adminAccounts.find((a) => a.roleId === 'role_super');
              const adminName = superAdmin?.name?.trim() || 'Ram';
              const adminInitials =
                adminName
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((part) => part[0].toUpperCase())
                  .join('')
                  .slice(0, 2) || 'R';
              return (
                <>
                  <div className="text-right hidden sm:block">
                    <p className="text-xs font-semibold text-slate-900 leading-tight">
                      {isRoleLocked ? effectiveRole?.name || 'Assigned User' : adminName}
                    </p>
                    {isRoleLocked ? (
                      <p className="text-[11px] leading-tight text-slate-500">
                        Assigned Access
                      </p>
                    ) : (
                      <select
                        aria-label="Preview role permissions"
                        value={previewRoleId ?? 'role_super'}
                        onChange={(e) =>
                          setPreviewRoleId(
                            e.target.value === 'role_super' ? null : e.target.value
                          )
                        }
                        className={`text-[11px] leading-tight bg-transparent text-right cursor-pointer focus:outline-none ${
                          previewRoleId ? 'text-orange-600 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {state.roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-orange-500 text-white font-display font-bold text-xs flex items-center justify-center">
                    {isRoleLocked
                      ? (effectiveRole?.name || 'A').slice(0, 1).toUpperCase()
                      : adminInitials}
                  </div>
                </>
              );
            })()}
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!isRoleLocked && previewRoleId && (
            <div className="mb-5 rounded-xl bg-orange-50 border border-orange-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-orange-900">
                Previewing sidebar as{' '}
                <strong className="font-semibold">{effectiveRole?.name}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRoleId(null);
                    navigateTo('settings_roles');
                  }}
                  className="font-semibold text-orange-700 hover:underline cursor-pointer"
                >
                  Back to Menu Permissions
                </button>
              </div>
            </div>
          )}

          {!isCurrentSectionAllowed ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center max-w-lg mx-auto mt-8 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-slate-900 text-lg">
                No Access
              </h2>
              <p className="text-xs text-slate-500">
                The <span className="font-semibold text-slate-700">{effectiveRole?.name}</span> role does not have permission to view this menu.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                {visibleSidebarGroups.length > 0 && (
                  <button
                    type="button"
                    onClick={() => navigateTo(firstAllowedSectionId)}
                    className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Go to Allowed Menu
                  </button>
                )}
                {!isRoleLocked && previewRoleId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewRoleId(null);
                      navigateTo('settings_roles');
                    }}
                    className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Exit Preview
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
          {activeSection === 'overview' && (
            <PlatformOverview onNavigate={navigateTo} />
          )}

          {(activeSection === 'config_categories' ||
            activeSection === 'config_filters' ||
            activeSection === 'config_tags' ||
            activeSection === 'config_payments' ||
            activeSection === 'config_sorting') && (
            <PlatformShopConfig subSection={activeSection} />
          )}

          {(activeSection === 'prod_categories' ||
            activeSection === 'menu_categories') && (
            <PlatformCategoryArchitecture subSection={activeSection} />
          )}

          {activeSection.startsWith('loyalty_') && (
            <PlatformLoyaltyPrototype
              section={activeSection as PlatformLoyaltySection}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'campaign_management' && <AllCampaignsPage />}

          {activeSection === 'coupon_management' && <CouponManagementPage />}

          {activeSection.startsWith('campaign_') &&
            activeSection !== 'campaign_management' && (
            <PlatformCampaignModules
              section={activeSection as PlatformCampaignSectionId}
              onNavigate={navigateTo}
            />
          )}

          {(activeSection === 'home_banners' ||
            activeSection === 'home_categories' ||
            activeSection === 'home_featured' ||
            activeSection === 'home_recommendations') && (
            <PlatformHomepage subSection={activeSection} />
          )}

          {activeSection === 'home_section_library' && (
            <PlatformSectionLibrary
              onNavigateToBuilder={() => navigateTo('home_builder')}
            />
          )}

          {activeSection === 'home_publishing_history' && (
            <PlatformPublishingHistory
              onNavigateToBuilder={() => navigateTo('home_builder')}
            />
          )}

          {(activeSection === 'content_audit' ||
            activeSection === 'content_reviews' ||
            activeSection === 'content_review_tags' ||
            activeSection === 'content_ai_summary') && (
            <PlatformContentReviews subSection={activeSection} />
          )}

          {(activeSection === 'moderation_dashboard' ||
            activeSection === 'moderation_reports' ||
            activeSection === 'moderation_settings') && (
            <PlatformReportManagement
              subSection={activeSection}
              onNavigate={navigateTo}
            />
          )}

          {(activeSection === 'community_mgmt' || activeSection === 'community') && (
            <PlatformCommunity />
          )}

          {activeSection === 'checkin_mgmt' && <PlatformCheckinManagement />}
          {activeSection === 'analytics_reports' && <PlatformAnalytics />}

          {activeSection === 'phase1_verticals' && <BusinessVerticalManagementPage />}
          {activeSection === 'phase1_shop_categories' && <ShopCategoryManagementPage />}
          {activeSection === 'phase1_product_categories' && <ProductCategoryManagementPage />}
          {activeSection === 'phase1_product_attributes' && <ProductAttributesManagementPage />}
          {activeSection === 'phase1_merchant_shop_config' && <MerchantShopConfigPage />}

          {activeSection === 'phase2_products' && (
            <ProductManagementPage onNavigateSection={navigateTo} />
          )}
          {activeSection === 'phase2_product_types' && <ProductTypesPage />}
          {activeSection === 'phase2_variants' && <ProductVariantsPage />}
          {activeSection === 'phase2_options' && <ProductOptionsAddonsPage />}
          {activeSection === 'phase2_pricing' && <PricingManagementPage />}
          {activeSection === 'phase2_inventory' && <InventoryManagementPage />}

          {activeSection === 'phase3_overview' && (
            <VerticalOverviewDashboard onNavigateSection={navigateTo} />
          )}
          {activeSection === 'phase3_food' && (
            <FoodRulesPage onBackToOverview={() => navigateTo('phase3_overview')} />
          )}
          {activeSection === 'phase3_drinks' && (
            <DrinksRulesPage onBackToOverview={() => navigateTo('phase3_overview')} />
          )}
          {activeSection === 'phase3_hotel' && (
            <HotelRulesPage onBackToOverview={() => navigateTo('phase3_overview')} />
          )}
          {activeSection === 'phase3_mall' && (
            <MallRulesPage onBackToOverview={() => navigateTo('phase3_overview')} />
          )}
          {activeSection === 'phase3_tours' && (
            <ToursRulesPage onBackToOverview={() => navigateTo('phase3_overview')} />
          )}
          {activeSection === 'phase3_sports' && (
            <SportsRulesPage onBackToOverview={() => navigateTo('phase3_overview')} />
          )}
          {activeSection === 'phase3_spa' && (
            <SpaRulesPage onBackToOverview={() => navigateTo('phase3_overview')} />
          )}
          {activeSection === 'phase3_policies' && (
            <SharedBusinessPoliciesPage onNavigateSection={navigateTo} />
          )}

          {activeSection === 'phase4_dashboard' && (
            <TransactionDashboardPage onNavigateDeepLink={handlePhase4DeepLink} />
          )}
          {activeSection === 'phase4_orders' && (
            <OrderManagementPage
              initialSelectedId={phase4DeepLinkId}
              onConsumeInitialId={() => setPhase4DeepLinkId(undefined)}
              onNavigateDeepLink={handlePhase4DeepLink}
            />
          )}
          {activeSection === 'phase4_bookings' && (
            <BookingManagementPage
              initialSelectedId={phase4DeepLinkId}
              onConsumeInitialId={() => setPhase4DeepLinkId(undefined)}
              onNavigateDeepLink={handlePhase4DeepLink}
            />
          )}
          {activeSection === 'phase4_payments' && (
            <PaymentManagementPage
              initialSelectedId={phase4DeepLinkId}
              onConsumeInitialId={() => setPhase4DeepLinkId(undefined)}
              onNavigateDeepLink={handlePhase4DeepLink}
            />
          )}
          {activeSection === 'phase4_cancellations' && (
            <CancellationManagementPage
              initialSelectedId={phase4DeepLinkId}
              onConsumeInitialId={() => setPhase4DeepLinkId(undefined)}
              onNavigateDeepLink={handlePhase4DeepLink}
            />
          )}
          {activeSection === 'phase4_refunds' && (
            <RefundManagementPage
              initialSelectedId={phase4DeepLinkId}
              onConsumeInitialId={() => setPhase4DeepLinkId(undefined)}
              onNavigateDeepLink={handlePhase4DeepLink}
            />
          )}
          {activeSection === 'phase4_settlements' && (
            <MerchantSettlementPage
              initialSelectedId={phase4DeepLinkId}
              onConsumeInitialId={() => setPhase4DeepLinkId(undefined)}
              onNavigateDeepLink={handlePhase4DeepLink}
            />
          )}

          {(activeSection === 'merchants' ||
            activeSection === 'users' ||
            activeSection === 'deals' ||
            activeSection === 'bookings' ||
            activeSection.startsWith('mkt_') ||
            activeSection.startsWith('finance_') ||
            activeSection.startsWith('settings_')) && (
            <PlatformCoreModules
              section={activeSection}
              previewRoleId={previewRoleId}
              onPreviewRole={setPreviewRoleId}
            />
          )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
