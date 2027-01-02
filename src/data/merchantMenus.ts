export interface MerchantMenuLeaf {
  id: string;
  label: string;
}

export interface MerchantMenuGroup {
  id: string;
  label: string;
  children?: MerchantMenuLeaf[];
}

export interface MerchantRolePreset {
  id: string;
  name: string;
  description: string;
  visibleMenus: string[];
  builtIn?: boolean;
}

export const MERCHANT_MENU_TREE: MerchantMenuGroup[] = [
  { id: 'overview', label: 'Dashboard' },
  { id: 'profile', label: 'Shop Profile' },
  { id: 'menu', label: 'Product & Service Management' },
  { id: 'orders', label: 'Order Management' },
  {
    id: 'loyalty_group',
    label: 'Loyalty & Rewards',
    children: [
      { id: 'loyalty_dashboard', label: 'Rewards Dashboard' },
      { id: 'loyalty_my_rewards', label: 'My Rewards' },
      { id: 'loyalty_redemptions', label: 'Redemption Management' },
    ],
  },
  {
    id: 'campaign_group',
    label: 'Campaigns & Rewards',
    children: [
      { id: 'camp_dashboard', label: 'Campaign Dashboard' },
      { id: 'camp_my_campaigns', label: 'My Campaigns' },
      { id: 'camp_create', label: 'Create Campaign' },
      { id: 'camp_winners', label: 'Winners & Rewards' },
      { id: 'camp_redemption', label: 'Coupon Redemption' },
      { id: 'camp_store_settings', label: 'Store Settings' },
    ],
  },
  { id: 'bookings', label: 'Booking Management' },
  { id: 'customer_requests', label: 'Customer Requests' },
  { id: 'checkin_verification', label: 'Check-in Code Verification' },
  { id: 'deals', label: 'Deals & Promotions' },
  { id: 'reviews', label: 'Review Management' },
  { id: 'photos', label: 'Photos Management' },
  { id: 'vouchers', label: 'Shop Vouchers' },
  { id: 'reports', label: 'Business Reports' },
  { id: 'finance', label: 'Finance / Wallet' },
  { id: 'settings', label: 'Account Settings' },
];

export const ALL_MERCHANT_MENU_IDS: string[] = MERCHANT_MENU_TREE.flatMap((g) =>
  g.children ? g.children.map((c) => c.id) : [g.id]
);

export const INITIAL_MERCHANT_ROLES: MerchantRolePreset[] = [
  {
    id: 'mrole_owner',
    name: 'Store Owner',
    description: 'Full access to every Merchant CMS module including Finance & Settings.',
    visibleMenus: ['*'],
    builtIn: true,
  },
  {
    id: 'mrole_manager',
    name: 'Store Manager',
    description: 'Daily store operations, rewards, campaigns, bookings, and reports (no Finance/Settings).',
    visibleMenus: ALL_MERCHANT_MENU_IDS.filter(
      (id) => id !== 'finance' && id !== 'settings'
    ),
    builtIn: true,
  },
  {
    id: 'mrole_cashier',
    name: 'Front Desk / Redemption',
    description: 'Orders, bookings, check-in verification, voucher & coupon redemption only.',
    visibleMenus: [
      'overview',
      'orders',
      'bookings',
      'customer_requests',
      'checkin_verification',
      'loyalty_redemptions',
      'camp_redemption',
      'vouchers',
    ],
    builtIn: true,
  },
  {
    id: 'mrole_marketing',
    name: 'Marketing & Rewards',
    description: 'Manage shop profile, menu, points rewards, campaigns, deals, reviews, and photos.',
    visibleMenus: [
      'overview',
      'profile',
      'menu',
      'loyalty_dashboard',
      'loyalty_my_rewards',
      'camp_dashboard',
      'camp_my_campaigns',
      'camp_create',
      'camp_winners',
      'deals',
      'reviews',
      'photos',
    ],
    builtIn: true,
  },
];

export const MERCHANT_ROLES_STORAGE_KEY = 'topgo_merchant_roles_v1';

export function loadSavedMerchantRoles(): MerchantRolePreset[] {
  if (typeof window === 'undefined') return INITIAL_MERCHANT_ROLES;
  try {
    const raw = window.localStorage.getItem(MERCHANT_ROLES_STORAGE_KEY);
    if (!raw) return INITIAL_MERCHANT_ROLES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_MERCHANT_ROLES;
    return parsed as MerchantRolePreset[];
  } catch {
    return INITIAL_MERCHANT_ROLES;
  }
}

export function persistMerchantRoles(roles: MerchantRolePreset[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MERCHANT_ROLES_STORAGE_KEY, JSON.stringify(roles));
  } catch {
    // ignore quota errors
  }
}

export function canMerchantRoleViewMenu(
  role: { id: string; visibleMenus: string[] } | undefined,
  menuId: string
): boolean {
  if (!role) return true;
  if (role.id === 'mrole_owner') return true;
  if (role.visibleMenus.includes('*')) return true;
  return role.visibleMenus.includes(menuId);
}
