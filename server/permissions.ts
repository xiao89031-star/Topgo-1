export interface PermissionDefinition {
  key: string;
  module: string;
  label: string;
  description: string;
  sensitive?: boolean;
}

export const PERMISSION_CATALOG: PermissionDefinition[] = [
  { key: 'dashboard.read', module: 'Dashboard', label: 'View Dashboard', description: 'View platform KPIs, alerts, and summary widgets' },
  { key: 'users.read', module: 'User Management', label: 'View Users', description: 'Browse user directory and activity summaries' },
  { key: 'users.pii.read', module: 'User Management', label: 'View Private User PII', description: 'View unmasked user email and phone numbers', sensitive: true },
  { key: 'users.manage', module: 'User Management', label: 'Activate / Suspend Users', description: 'Change user account active/suspended status', sensitive: true },
  { key: 'merchants.read', module: 'Merchant Management', label: 'View Merchants & Shops', description: 'Inspect merchant applications, shops, and details' },
  { key: 'merchants.approve', module: 'Merchant Management', label: 'Approve / Reject / Suspend Merchants', description: 'Verify, approve, reject, suspend, or activate merchants', sensitive: true },
  { key: 'shop_config.read', module: 'Shop Configuration', label: 'View Shop Configuration', description: 'Read shop categories, tags, filters, payment methods, and sorting' },
  { key: 'shop_config.manage', module: 'Shop Configuration', label: 'Manage Shop Configuration', description: 'Create, edit, reorder, activate/deactivate shop configuration entities' },
  { key: 'product_config.read', module: 'Product Configuration', label: 'View Product Configuration', description: 'View product categories, subcategories, and shop mappings' },
  { key: 'product_config.manage', module: 'Product Configuration', label: 'Manage Product Config & Mappings', description: 'Manage product categories and Shop-to-Product Category Mappings' },
  { key: 'products.read', module: 'Product Management', label: 'View Products', description: 'Inspect submitted and published merchant products' },
  { key: 'products.approve', module: 'Product Management', label: 'Approve / Reject / Suspend Products', description: 'Moderate merchant products before publication', sensitive: true },
  { key: 'homepage.read', module: 'Homepage Management', label: 'View Homepage Config', description: 'View banners, featured shops, recommendations, and sections' },
  { key: 'homepage.manage', module: 'Homepage Management', label: 'Manage Homepage Config', description: 'Edit banners, featured shops, recommendations, and homepage sections' },
  { key: 'community.read', module: 'Community Management', label: 'View Community & Reports', description: 'Inspect user and merchant community posts and reports' },
  { key: 'community.moderate', module: 'Community Management', label: 'Approve / Reject / Hide Posts', description: 'Review merchant official posts, moderate user posts, resolve reports' },
  { key: 'community.delete', module: 'Community Management', label: 'Delete Community Posts', description: 'Permanently remove community posts', sensitive: true },
  { key: 'deals.read', module: 'Deal Management', label: 'View Deals & Vouchers', description: 'Inspect merchant deals, vouchers, and redemption logs' },
  { key: 'deals.approve', module: 'Deal Management', label: 'Approve / Reject / Suspend Deals', description: 'Approve or reject merchant deals before publication', sensitive: true },
  { key: 'bookings.read', module: 'Booking Management', label: 'View Bookings', description: 'Inspect platform bookings, cancellations, and disputes' },
  { key: 'bookings.manage', module: 'Booking Management', label: 'Manage Bookings & Disputes', description: 'Update booking statuses and resolve disputes' },
  { key: 'rewards.read', module: 'Membership & Rewards', label: 'View Membership & Rewards', description: 'View membership levels, points rules, check-in, rewards, referrals' },
  { key: 'rewards.manage', module: 'Membership & Rewards', label: 'Configure Membership & Rewards', description: 'Update platform-wide membership levels, points rules, and rewards' },
  { key: 'rewards.adjust_points', module: 'Membership & Rewards', label: 'Manual Points Adjustment', description: 'Manually credit or debit user points with audit trail', sensitive: true },
  { key: 'reviews.read', module: 'Review Management', label: 'View Reviews & Tags', description: 'Inspect reviews, review tags, and AI summaries' },
  { key: 'reviews.moderate', module: 'Review Management', label: 'Moderate Reviews & Media', description: 'Approve/hide reviews, moderate review tags and merchant photos' },
  { key: 'notifications.read', module: 'Notification Management', label: 'View Notifications', description: 'View templates and notification dispatch history' },
  { key: 'notifications.manage', module: 'Notification Management', label: 'Manage Notifications', description: 'Create templates and record targeted notifications' },
  { key: 'finance.read', module: 'Finance', label: 'View Finance Reports', description: 'View transactions, revenue, settlements, and refund requests' },
  { key: 'finance.manage', module: 'Finance', label: 'Process Settlements & Refunds', description: 'Approve/reject refunds and mark settlements paid', sensitive: true },
  { key: 'analytics.read', module: 'Analytics & Reports', label: 'View Analytics & Reports', description: 'Access platform-wide analytics dashboards and reports' },
  { key: 'settings.read', module: 'System Settings', label: 'View System Settings', description: 'Read general, language, search, location, and app settings' },
  { key: 'settings.manage', module: 'System Settings', label: 'Manage System Settings', description: 'Modify platform-wide system, language, search, and location settings', sensitive: true },
  { key: 'rbac.read', module: 'Admin Roles & Permissions', label: 'View Admins & Roles', description: 'View admin accounts and role permission matrices' },
  { key: 'rbac.manage', module: 'Admin Roles & Permissions', label: 'Manage Admins & Roles', description: 'Create/disable admin accounts and edit role permissions', sensitive: true },
  { key: 'audit.read', module: 'Audit Logs', label: 'View Audit Logs', description: 'Inspect platform audit trail and change histories' },
];

export const ALL_PERMISSION_KEYS: string[] = PERMISSION_CATALOG.map((p) => p.key);

export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  role_super: ALL_PERMISSION_KEYS,
  role_ops: [
    'dashboard.read',
    'users.read',
    'merchants.read',
    'merchants.approve',
    'shop_config.read',
    'product_config.read',
    'products.read',
    'products.approve',
    'homepage.read',
    'homepage.manage',
    'community.read',
    'community.moderate',
    'deals.read',
    'deals.approve',
    'bookings.read',
    'bookings.manage',
    'reviews.read',
    'reviews.moderate',
    'notifications.read',
    'analytics.read',
    'audit.read',
  ],
  role_finance: [
    'dashboard.read',
    'users.read',
    'merchants.read',
    'deals.read',
    'bookings.read',
    'finance.read',
    'finance.manage',
    'analytics.read',
    'audit.read',
  ],
  role_viewer: [
    'dashboard.read',
    'users.read',
    'merchants.read',
    'shop_config.read',
    'product_config.read',
    'products.read',
    'homepage.read',
    'community.read',
    'deals.read',
    'bookings.read',
    'rewards.read',
    'reviews.read',
    'notifications.read',
    'finance.read',
    'analytics.read',
    'settings.read',
    'audit.read',
  ],
};

export function hasPermission(permissions: string[], required: string): boolean {
  return permissions.includes('*') || permissions.includes(required);
}
