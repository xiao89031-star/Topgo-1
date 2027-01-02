import { ActiveSystem, RolePermission } from '../types/topgo';
import { ALL_PLATFORM_MENU_IDS, getEffectiveVisibleMenus } from '../data/platformMenus';

export interface ShareAccessConfig {
  /** Whether the visitor opened an assigned share link (hides switcher & locks role). */
  locked: boolean;
  /** Optional target system from URL (?system=user|platform|merchant). */
  system?: ActiveSystem;
  /** Optional assigned role ID (?role=role_ops|role_finance|role_viewer|custom...). */
  roleId?: string;
  /** Optional display label for custom shared roles (?name=...). */
  roleName?: string;
  /** Optional explicitly assigned menu IDs encoded in the URL (?menus=...). */
  assignedMenus?: string[];
  /** Optional target merchant ID when sharing Merchant CMS (?merchant=...). */
  merchantId?: string;
}

const VALID_MENU_SET = new Set(ALL_PLATFORM_MENU_IDS);

function sanitizeMenuIds(ids: string[]): string[] {
  return Array.from(new Set(ids.map((id) => id.trim()).filter((id) => VALID_MENU_SET.has(id))));
}

/** Encode menu IDs compactly into a URL-safe base64 string for GitHub Pages links. */
export function encodeShareMenus(menuIds: string[]): string {
  const clean = sanitizeMenuIds(menuIds);
  if (clean.length === 0) return '';
  try {
    const raw = clean.join(',');
    const b64 = btoa(raw);
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return clean.join(',');
  }
}

/** Decode menu IDs from a URL param (supports URL-safe base64 or plain comma list). */
export function decodeShareMenus(encoded: string | null): string[] | undefined {
  if (!encoded) return undefined;
  const trimmed = encoded.trim();
  if (!trimmed) return [];
  // Fallback for plain comma-separated IDs (e.g. manually crafted links)
  if (trimmed.includes(',')) {
    return sanitizeMenuIds(trimmed.split(','));
  }
  try {
    const padded = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const decoded = atob(padded + '='.repeat(padLen));
    return sanitizeMenuIds(decoded.split(','));
  } catch {
    return sanitizeMenuIds([trimmed]);
  }
}

/** Parse current URL query params into an immutable share-access config. */
export function getShareAccessFromUrl(): ShareAccessConfig {
  if (typeof window === 'undefined') {
    return { locked: false };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const rawSystem = params.get('system');
    const system: ActiveSystem | undefined =
      rawSystem === 'user' || rawSystem === 'platform' || rawSystem === 'merchant'
        ? rawSystem
        : undefined;

    const rawRole = params.get('role')?.trim() || undefined;
    const rawName = params.get('name')?.trim() || undefined;
    const rawMenus = params.get('menus');
    const assignedMenus = rawMenus !== null ? decodeShareMenus(rawMenus) : undefined;
    const merchantId = params.get('merchant')?.trim() || undefined;
    const explicitLock = params.get('lock');

    const hasShareTarget = Boolean(
      system || rawRole || assignedMenus !== undefined || merchantId
    );
    const locked = explicitLock === '1' || (explicitLock !== '0' && hasShareTarget);

    return {
      locked,
      system,
      roleId: rawRole,
      roleName: rawName,
      assignedMenus,
      merchantId,
    };
  } catch {
    return { locked: false };
  }
}

function getBaseShareUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

/** Build a GitHub-Pages-safe share URL for a Platform CMS role and its current assigned menus. */
export function buildRoleShareUrl(role: RolePermission): string {
  const params = new URLSearchParams();
  params.set('system', 'platform');
  params.set('role', role.id);
  if (role.id !== 'role_super') {
    params.set('name', role.name);
    const effective = getEffectiveVisibleMenus(role);
    const encoded = effective.includes('*')
      ? encodeShareMenus(ALL_PLATFORM_MENU_IDS)
      : encodeShareMenus(effective);
    params.set('menus', encoded);
  }
  params.set('lock', '1');
  return `${getBaseShareUrl()}?${params.toString()}`;
}

/** Build a GitHub-Pages-safe share URL for the User App preview. */
export function buildUserShareUrl(): string {
  const params = new URLSearchParams();
  params.set('system', 'user');
  params.set('lock', '1');
  return `${getBaseShareUrl()}?${params.toString()}`;
}

/** Build a GitHub-Pages-safe share URL locked to a specific Merchant CMS store. */
export function buildMerchantShareUrl(merchantId: string): string {
  const params = new URLSearchParams();
  params.set('system', 'merchant');
  params.set('merchant', merchantId);
  params.set('lock', '1');
  return `${getBaseShareUrl()}?${params.toString()}`;
}
