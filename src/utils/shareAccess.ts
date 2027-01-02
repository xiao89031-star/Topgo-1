import { ActiveSystem, RolePermission } from '../types/topgo';
import { ALL_PLATFORM_MENU_IDS, getEffectiveVisibleMenus } from '../data/platformMenus';
import { ALL_MERCHANT_MENU_IDS, MerchantRolePreset } from '../data/merchantMenus';

export interface ShareAccessConfig {
  /** Whether the visitor opened an assigned share link (hides switcher & locks role). */
  locked: boolean;
  /** Optional target system from URL (?system=user|platform|merchant). */
  system?: ActiveSystem;
  /** Optional assigned role ID (?role=...). */
  roleId?: string;
  /** Optional display label for custom shared roles (?name=...). */
  roleName?: string;
  /** Optional explicitly assigned Platform CMS menu IDs encoded in URL (?menus=...). */
  assignedMenus?: string[];
  /** Optional explicitly assigned Merchant CMS menu IDs encoded in URL (?mmenus=...). */
  assignedMerchantMenus?: string[];
  /** Optional target merchant ID when sharing Merchant CMS (?merchant=...). */
  merchantId?: string;
}

const VALID_PLATFORM_MENU_SET = new Set(ALL_PLATFORM_MENU_IDS);
const VALID_MERCHANT_MENU_SET = new Set(ALL_MERCHANT_MENU_IDS);

function sanitizeIds(ids: string[], validSet: Set<string>): string[] {
  return Array.from(new Set(ids.map((id) => id.trim()).filter((id) => validSet.has(id))));
}

function encodeMenuList(menuIds: string[], validSet: Set<string>): string {
  const clean = sanitizeIds(menuIds, validSet);
  if (clean.length === 0) return '';
  try {
    const raw = clean.join(',');
    const b64 = btoa(raw);
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return clean.join(',');
  }
}

function decodeMenuList(encoded: string | null, validSet: Set<string>): string[] | undefined {
  if (!encoded) return undefined;
  const trimmed = encoded.trim();
  if (!trimmed) return [];
  if (trimmed.includes(',')) {
    return sanitizeIds(trimmed.split(','), validSet);
  }
  try {
    const padded = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const decoded = atob(padded + '='.repeat(padLen));
    return sanitizeIds(decoded.split(','), validSet);
  } catch {
    return sanitizeIds([trimmed], validSet);
  }
}

/** Encode Platform CMS menu IDs compactly into a URL-safe base64 string. */
export function encodeShareMenus(menuIds: string[]): string {
  return encodeMenuList(menuIds, VALID_PLATFORM_MENU_SET);
}

/** Decode Platform CMS menu IDs from a URL param. */
export function decodeShareMenus(encoded: string | null): string[] | undefined {
  return decodeMenuList(encoded, VALID_PLATFORM_MENU_SET);
}

/** Encode Merchant CMS menu IDs compactly into a URL-safe base64 string. */
export function encodeMerchantShareMenus(menuIds: string[]): string {
  return encodeMenuList(menuIds, VALID_MERCHANT_MENU_SET);
}

/** Decode Merchant CMS menu IDs from a URL param. */
export function decodeMerchantShareMenus(encoded: string | null): string[] | undefined {
  return decodeMenuList(encoded, VALID_MERCHANT_MENU_SET);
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
    const rawMerchantMenus = params.get('mmenus');
    const merchantId = params.get('merchant')?.trim() || undefined;
    const explicitLock = params.get('lock');

    const assignedMenus =
      system !== 'merchant' && rawMenus !== null
        ? decodeShareMenus(rawMenus)
        : undefined;

    const assignedMerchantMenus =
      rawMerchantMenus !== null
        ? decodeMerchantShareMenus(rawMerchantMenus)
        : system === 'merchant' && rawMenus !== null
        ? decodeMerchantShareMenus(rawMenus)
        : undefined;

    const hasShareTarget = Boolean(
      system ||
        rawRole ||
        assignedMenus !== undefined ||
        assignedMerchantMenus !== undefined ||
        merchantId
    );
    const locked = explicitLock === '1' || (explicitLock !== '0' && hasShareTarget);

    return {
      locked,
      system,
      roleId: rawRole,
      roleName: rawName,
      assignedMenus,
      assignedMerchantMenus,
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

/** Build a GitHub-Pages-safe share URL locked to a specific Merchant CMS store & optional role permissions. */
export function buildMerchantShareUrl(
  merchantId: string,
  role?: MerchantRolePreset
): string {
  const params = new URLSearchParams();
  params.set('system', 'merchant');
  params.set('merchant', merchantId);
  if (role) {
    params.set('role', role.id);
    if (role.id !== 'mrole_owner') {
      params.set('name', role.name);
      const encoded = role.visibleMenus.includes('*')
        ? encodeMerchantShareMenus(ALL_MERCHANT_MENU_IDS)
        : encodeMerchantShareMenus(role.visibleMenus);
      params.set('mmenus', encoded);
    }
  }
  params.set('lock', '1');
  return `${getBaseShareUrl()}?${params.toString()}`;
}
