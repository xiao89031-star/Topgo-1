import { RolePermission } from '../types/topgo';

export interface PlatformMenuChild {
  id: string;
  label: string;
}

export interface PlatformMenuGroup {
  id: string;
  label: string;
  children?: PlatformMenuChild[];
}

export const PLATFORM_MENU_TREE: PlatformMenuGroup[] = [
  { id: 'overview', label: 'Dashboard' },
  { id: 'merchants', label: 'Merchants' },
  { id: 'users', label: 'Users' },
  { id: 'deals', label: 'Group Deals' },
  {
    id: 'loyalty_rewards',
    label: 'Loyalty & Rewards',
    children: [
      { id: 'loyalty_dashboard', label: 'Loyalty Dashboard' },
      { id: 'loyalty_earning', label: 'Earn Points Settings' },
      { id: 'loyalty_ledger', label: 'Points Ledger' },
      { id: 'loyalty_membership', label: 'Membership Management' },
    ],
  },
  { id: 'campaign_management', label: 'Campaign Management' },
  { id: 'coupon_management', label: 'Coupon Management' },
  {
    id: 'platform_configuration',
    label: 'Platform Configuration',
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
    children: [
      { id: 'community_mgmt', label: 'Community Management' },
      { id: 'moderation_dashboard', label: 'Moderation Dashboard' },
      { id: 'moderation_reports', label: 'Report Management' },
      { id: 'moderation_settings', label: 'Report Settings' },
    ],
  },
  { id: 'analytics_reports', label: 'Reports & Analytics' },
  { id: 'bookings', label: 'Booking Management' },
  {
    id: 'marketing',
    label: 'Marketing',
    children: [
      { id: 'mkt_promotions', label: 'Promotions' },
      { id: 'mkt_vouchers', label: 'Vouchers' },
      { id: 'mkt_campaigns', label: 'Campaigns' },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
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

export const ALL_PLATFORM_MENU_IDS: string[] = PLATFORM_MENU_TREE.flatMap((g) =>
  g.children ? g.children.map((c) => c.id) : [g.id]
);

export function getDefaultVisibleMenusForRole(roleId: string): string[] {
  if (roleId === 'role_super') return ['*'];
  if (roleId === 'role_ops') {
    return [
      'overview',
      'merchants',
      'users',
      'deals',
      'loyalty_dashboard',
      'loyalty_ledger',
      'loyalty_membership',
      'campaign_management',
      'coupon_management',
      'phase2_products',
      'phase4_bookings',
      'checkin_mgmt',
      'home_banners',
      'home_categories',
      'home_featured',
      'home_recommendations',
      'home_builder',
      'home_section_library',
      'home_publishing_history',
      'content_audit',
      'content_reviews',
      'content_review_tags',
      'content_ai_summary',
      'community_mgmt',
      'moderation_dashboard',
      'moderation_reports',
      'moderation_settings',
      'analytics_reports',
      'bookings',
      'mkt_promotions',
      'mkt_vouchers',
      'mkt_campaigns',
    ];
  }
  if (roleId === 'role_finance') {
    return [
      'overview',
      'merchants',
      'coupon_management',
      'phase4_dashboard',
      'phase4_orders',
      'phase4_payments',
      'phase4_cancellations',
      'phase4_refunds',
      'phase4_settlements',
      'analytics_reports',
      'finance_transactions',
      'finance_settlements',
      'finance_commission',
      'finance_refunds',
      'settings_audit',
    ];
  }
  if (roleId === 'role_viewer') {
    return [
      'overview',
      'merchants',
      'users',
      'loyalty_dashboard',
      'campaign_management',
      'coupon_management',
      'analytics_reports',
      'settings_audit',
    ];
  }
  return ['overview'];
}

export function getEffectiveVisibleMenus(role: RolePermission | undefined): string[] {
  if (!role) return ['*'];
  if (Array.isArray(role.visibleMenus)) return role.visibleMenus;
  return getDefaultVisibleMenusForRole(role.id);
}

export function canRoleViewMenu(
  role: RolePermission | undefined,
  menuId: string
): boolean {
  if (!role) return true;
  if (role.id === 'role_super') return true;
  const menus = getEffectiveVisibleMenus(role);
  if (menus.includes('*')) return true;
  return menus.includes(menuId);
}
