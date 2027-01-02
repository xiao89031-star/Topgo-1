import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  Link2,
  Lock,
  Plus,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import {
  ALL_PLATFORM_MENU_IDS,
  PLATFORM_MENU_TREE,
  canRoleViewMenu,
  getEffectiveVisibleMenus,
} from '../../data/platformMenus';
import {
  ALL_MERCHANT_MENU_IDS,
  MERCHANT_MENU_TREE,
  MerchantRolePreset,
  canMerchantRoleViewMenu,
  loadSavedMerchantRoles,
  persistMerchantRoles,
} from '../../data/merchantMenus';
import {
  buildMerchantShareUrl,
  buildRoleShareUrl,
  buildUserShareUrl,
} from '../../utils/shareAccess';

interface MenuPermissionsPageProps {
  onPreviewRole?: (roleId: string | null) => void;
  previewRoleId?: string | null;
}

const BUILT_IN_PLATFORM_ROLE_IDS = new Set([
  'role_super',
  'role_ops',
  'role_finance',
  'role_viewer',
]);

const BUILT_IN_MERCHANT_ROLE_IDS = new Set([
  'mrole_owner',
  'mrole_manager',
  'mrole_cashier',
  'mrole_marketing',
]);

function PillSwitch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
      } ${checked ? 'bg-orange-500' : 'bg-slate-200'}`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function shortenRoleName(name: string): string {
  if (name === 'Operations & Content Moderator') return 'Operations';
  if (name === 'Finance Controller') return 'Finance';
  if (name === 'Read-Only Auditor') return 'Auditor';
  if (name === 'Front Desk / Redemption') return 'Front Desk';
  if (name === 'Marketing & Rewards') return 'Marketing';
  return name;
}

interface UnifiedMenuGroup {
  id: string;
  label: string;
  children?: { id: string; label: string }[];
}

export const MenuPermissionsPage: React.FC<MenuPermissionsPageProps> = ({
  onPreviewRole,
  previewRoleId,
}) => {
  const {
    state,
    updateRoleVisibleMenus,
    addRole,
    deleteRole,
    showToast,
  } = useTopGo();

  const [scope, setScope] = useState<'platform' | 'merchant'>('platform');
  const [merchantRoles, setMerchantRoles] = useState<MerchantRolePreset[]>(() =>
    loadSavedMerchantRoles()
  );
  const [viewMode, setViewMode] = useState<'by_menu' | 'by_role'>('by_menu');
  const [selectedPlatformRoleId, setSelectedPlatformRoleId] = useState<string>(
    state.roles[1]?.id ?? state.roles[0]?.id ?? 'role_super'
  );
  const [selectedMerchantRoleId, setSelectedMerchantRoleId] = useState<string>(
    () => loadSavedMerchantRoles()[1]?.id ?? 'mrole_manager'
  );
  const [search, setSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    PLATFORM_MENU_TREE.forEach((g) => {
      if (g.children) initial[g.id] = true;
    });
    MERCHANT_MENU_TREE.forEach((g) => {
      if (g.children) initial[g.id] = true;
    });
    return initial;
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [copyFromRoleId, setCopyFromRoleId] = useState('empty');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareMerchantId, setShareMerchantId] = useState<string>(
    state.merchants[0]?.id ?? 'm_malis'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isMerchant = scope === 'merchant';
  const lockedSuperId = isMerchant ? 'mrole_owner' : 'role_super';
  const activeMenuTree: UnifiedMenuGroup[] = isMerchant
    ? MERCHANT_MENU_TREE
    : PLATFORM_MENU_TREE;
  const activeAllMenuIds = isMerchant ? ALL_MERCHANT_MENU_IDS : ALL_PLATFORM_MENU_IDS;
  const builtInIds = isMerchant ? BUILT_IN_MERCHANT_ROLE_IDS : BUILT_IN_PLATFORM_ROLE_IDS;

  const activeRoles = isMerchant ? merchantRoles : state.roles;
  const selectedRoleId = isMerchant ? selectedMerchantRoleId : selectedPlatformRoleId;
  const selectedRole =
    activeRoles.find((r) => r.id === selectedRoleId) ?? activeRoles[0];

  const updateMerchantRoles = (updater: (prev: MerchantRolePreset[]) => MerchantRolePreset[]) => {
    setMerchantRoles((prev) => {
      const next = updater(prev);
      persistMerchantRoles(next);
      return next;
    });
  };

  const canActiveRoleView = (
    role: { id: string; visibleMenus?: string[] },
    menuId: string
  ) =>
    isMerchant
      ? canMerchantRoleViewMenu(
          { id: role.id, visibleMenus: role.visibleMenus ?? [] },
          menuId
        )
      : canRoleViewMenu(
          role as (typeof state.roles)[number],
          menuId
        );

  const getRoleShareUrl = (role: {
    id: string;
    name: string;
    description: string;
    visibleMenus?: string[];
  }) => {
    if (isMerchant) {
      return buildMerchantShareUrl(shareMerchantId, {
        ...role,
        visibleMenus: role.visibleMenus ?? [],
      });
    }
    return buildRoleShareUrl(role as (typeof state.roles)[number]);
  };

  const copyShareUrl = async (url: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      showToast(`Copied share link for ${label}.`);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      try {
        const input = document.createElement('textarea');
        input.value = url;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        setCopiedKey(key);
        showToast(`Copied share link for ${label}.`);
        setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
      } catch {
        setShareModalOpen(true);
        showToast('Open Share Links to copy the URL manually.');
      }
    }
  };

  const filteredTree = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeMenuTree;
    return activeMenuTree
      .map((group) => {
        const groupMatch = group.label.toLowerCase().includes(q);
        if (!group.children) return groupMatch ? group : null;
        if (groupMatch) return group;
        const matchedChildren = group.children.filter((c) =>
          c.label.toLowerCase().includes(q)
        );
        if (matchedChildren.length === 0) return null;
        return { ...group, children: matchedChildren };
      })
      .filter(Boolean) as UnifiedMenuGroup[];
  }, [activeMenuTree, search]);

  const setMenusForRole = (roleId: string, menus: string[]) => {
    if (roleId === lockedSuperId) return;
    if (isMerchant) {
      updateMerchantRoles((prev) =>
        prev.map((r) => (r.id === roleId ? { ...r, visibleMenus: menus } : r))
      );
    } else {
      updateRoleVisibleMenus(roleId, menus);
    }
  };

  const getCurrentMenus = (roleId: string): string[] => {
    if (isMerchant) {
      const role = merchantRoles.find((r) => r.id === roleId);
      if (!role) return [];
      return role.visibleMenus.includes('*')
        ? [...ALL_MERCHANT_MENU_IDS]
        : [...role.visibleMenus];
    }
    const role = state.roles.find((r) => r.id === roleId);
    if (!role) return [];
    const eff = getEffectiveVisibleMenus(role);
    return eff.includes('*') ? [...ALL_PLATFORM_MENU_IDS] : [...eff];
  };

  const toggleMenuForRole = (roleId: string, menuId: string) => {
    if (roleId === lockedSuperId) return;
    const current = new Set(getCurrentMenus(roleId));
    if (current.has(menuId)) {
      current.delete(menuId);
    } else {
      current.add(menuId);
    }
    setMenusForRole(roleId, Array.from(current));
  };

  const toggleGroupForRole = (roleId: string, childIds: string[]) => {
    if (roleId === lockedSuperId) return;
    const current = new Set(getCurrentMenus(roleId));
    const allChecked = childIds.every((id) => current.has(id));
    if (allChecked) {
      childIds.forEach((id) => current.delete(id));
    } else {
      childIds.forEach((id) => current.add(id));
    }
    setMenusForRole(roleId, Array.from(current));
  };

  const setAllForRole = (roleId: string, visible: boolean) => {
    if (roleId === lockedSuperId) return;
    setMenusForRole(roleId, visible ? [...activeAllMenuIds] : []);
    showToast(visible ? 'All menus enabled for role.' : 'All menus hidden for role.');
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    let initialMenus: string[] = ['overview'];
    if (copyFromRoleId !== 'empty') {
      const srcMenus = getCurrentMenus(copyFromRoleId);
      if (srcMenus.length > 0) initialMenus = srcMenus;
    }

    if (isMerchant) {
      const id = `mrole_${Date.now()}`;
      const newRole: MerchantRolePreset = {
        id,
        name: newRoleName.trim(),
        description:
          newRoleDesc.trim() || 'Custom Merchant CMS role permission preset.',
        visibleMenus: initialMenus,
      };
      updateMerchantRoles((prev) => [...prev, newRole]);
      setSelectedMerchantRoleId(id);
    } else {
      const id = addRole({
        name: newRoleName.trim(),
        description: newRoleDesc.trim(),
        visibleMenus: initialMenus,
      });
      setSelectedPlatformRoleId(id);
    }

    setNewRoleName('');
    setNewRoleDesc('');
    setCopyFromRoleId('empty');
    setCreateOpen(false);
    showToast(`${isMerchant ? 'Merchant' : 'Platform'} role "${newRoleName.trim()}" created.`);
  };

  const handleDeleteRole = (roleId: string, roleName: string) => {
    if (builtInIds.has(roleId)) return;
    if (isMerchant) {
      updateMerchantRoles((prev) => prev.filter((r) => r.id !== roleId));
      setSelectedMerchantRoleId('mrole_manager');
    } else {
      deleteRole(roleId);
      if (previewRoleId === roleId) onPreviewRole?.(null);
      setSelectedPlatformRoleId('role_ops');
    }
    showToast(`Role "${roleName}" deleted.`);
  };

  const getVisibleCount = (
    role: { id: string; visibleMenus?: string[] },
    merchantMode = isMerchant
  ) => {
    const allIds = merchantMode ? ALL_MERCHANT_MENU_IDS : ALL_PLATFORM_MENU_IDS;
    const superId = merchantMode ? 'mrole_owner' : 'role_super';
    if (role.id === superId) return allIds.length;
    const menus = merchantMode
      ? role.visibleMenus ?? []
      : getEffectiveVisibleMenus(role as (typeof state.roles)[number]);
    if (menus.includes('*')) return allIds.length;
    return allIds.filter((id) => menus.includes(id)).length;
  };

  const adminsForRole = (roleId: string) =>
    state.adminAccounts.filter((a) => a.roleId === roleId);

  const selectedMerchantName =
    state.merchants.find((m) => m.id === shareMerchantId)?.name ?? 'Merchant Store';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">
            Menu Permissions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isMerchant
              ? 'Assign which menus store staff can access in Merchant CMS, then copy no-login share links.'
              : 'Choose which roles can see or hide each Platform CMS menu. Changes apply immediately.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!isMerchant && previewRoleId && onPreviewRole && (
            <button
              type="button"
              onClick={() => onPreviewRole(null)}
              className="px-3.5 py-2 rounded-lg border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer whitespace-nowrap"
            >
              Exit Preview
            </button>
          )}
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Link2 className="w-3.5 h-3.5 text-orange-600" />
            Share Links
          </button>
          <button
            type="button"
            onClick={() => {
              setCopyFromRoleId('empty');
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {isMerchant ? 'New Merchant Role' : 'New Role'}
          </button>
        </div>
      </div>

      {/* Scope Switcher + Merchant Store Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 self-start">
          <button
            type="button"
            onClick={() => {
              setScope('platform');
              setSearch('');
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              scope === 'platform'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Platform CMS
          </button>
          <button
            type="button"
            onClick={() => {
              setScope('merchant');
              setSearch('');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              scope === 'merchant'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Merchant CMS
          </button>
        </div>

        {isMerchant && (
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5">
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
              Share Link Store:
            </span>
            <select
              aria-label="Target merchant store for share links"
              value={shareMerchantId}
              onChange={(e) => setShareMerchantId(e.target.value)}
              className="text-xs font-semibold text-slate-900 bg-transparent focus:outline-none cursor-pointer max-w-[200px]"
            >
              {state.merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Role Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {activeRoles.map((r) => {
          const members = isMerchant ? [] : adminsForRole(r.id);
          const count = getVisibleCount(r);
          const isPreviewing = !isMerchant && previewRoleId === r.id;
          const isSelected = viewMode === 'by_role' && selectedRole?.id === r.id;
          return (
            <div
              key={r.id}
              onClick={() => {
                if (isMerchant) {
                  setSelectedMerchantRoleId(r.id);
                } else {
                  setSelectedPlatformRoleId(r.id);
                }
                setViewMode('by_role');
              }}
              className={`bg-white rounded-xl border p-4 cursor-pointer transition-colors ${
                isSelected
                  ? 'border-orange-400 ring-1 ring-orange-100'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display font-bold text-slate-900 text-sm truncate">
                    {shortenRoleName(r.name)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {!isMerchant && (
                      <>
                        {members.length} {members.length === 1 ? 'admin' : 'admins'} ·{' '}
                      </>
                    )}
                    {r.id === lockedSuperId
                      ? 'All menus'
                      : `${count} / ${activeAllMenuIds.length} menus`}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const label = isMerchant
                        ? `${selectedMerchantName} (${r.name})`
                        : r.name;
                      void copyShareUrl(getRoleShareUrl(r), `card_${r.id}`, label);
                    }}
                    title={
                      isMerchant
                        ? `Copy no-login Merchant CMS link for ${selectedMerchantName}`
                        : 'Copy no-login share link for this role'
                    }
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      copiedKey === `card_${r.id}`
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'border-slate-200 text-slate-500 hover:text-orange-600 hover:border-orange-300'
                    }`}
                  >
                    {copiedKey === `card_${r.id}` ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {!isMerchant && onPreviewRole && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewRole(isPreviewing ? null : r.id);
                      }}
                      title="Preview sidebar as this role"
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                        isPreviewing
                          ? 'bg-orange-500 border-orange-500 text-white'
                          : 'border-slate-200 text-slate-500 hover:text-orange-600 hover:border-orange-300'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {isMerchant ? (
                <p className="text-[11px] text-slate-400 mt-2 truncate">
                  {r.description}
                </p>
              ) : (
                members.length > 0 && (
                  <p className="text-[11px] text-slate-400 mt-2 truncate">
                    {members.map((m) => m.name).join(', ')}
                  </p>
                )
              )}
            </div>
          );
        })}
      </div>

      {/* Main White Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Top Toolbar */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 self-start">
            <button
              type="button"
              onClick={() => setViewMode('by_menu')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'by_menu'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Menu
            </button>
            <button
              type="button"
              onClick={() => setViewMode('by_role')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'by_role'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Role
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isMerchant ? 'Search merchant menu...' : 'Search menu...'}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-orange-400"
              />
            </div>

            {viewMode === 'by_role' && selectedRole && (
              <button
                type="button"
                onClick={() => {
                  const label = isMerchant
                    ? `${selectedMerchantName} (${selectedRole.name})`
                    : selectedRole.name;
                  void copyShareUrl(
                    getRoleShareUrl(selectedRole),
                    `toolbar_${selectedRole.id}`,
                    label
                  );
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-orange-200 bg-orange-50 text-xs font-semibold text-orange-700 hover:bg-orange-100 cursor-pointer whitespace-nowrap"
              >
                {copiedKey === `toolbar_${selectedRole.id}` ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" />
                )}
                <span>Copy Share Link</span>
              </button>
            )}

            {viewMode === 'by_role' &&
              selectedRole &&
              selectedRole.id !== lockedSuperId && (
                <>
                  <button
                    type="button"
                    onClick={() => setAllForRole(selectedRole.id, true)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Show All
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllForRole(selectedRole.id, false)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Hide All
                  </button>
                  {!builtInIds.has(selectedRole.id) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteRole(selectedRole.id, selectedRole.name)
                      }
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete custom role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
          </div>
        </div>

        {/* BY MENU MATRIX VIEW */}
        {viewMode === 'by_menu' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold min-w-[260px]">
                    {isMerchant ? 'Merchant CMS Menu' : 'Menu'}
                  </th>
                  {activeRoles.map((role) => (
                    <th
                      key={role.id}
                      className="px-4 py-3 font-semibold text-center whitespace-nowrap min-w-[110px]"
                    >
                      <div className="inline-flex items-center gap-1">
                        <span>{shortenRoleName(role.name)}</span>
                        {role.id === lockedSuperId && (
                          <Lock className="w-3 h-3 text-slate-400" />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTree.length === 0 ? (
                  <tr>
                    <td
                      colSpan={activeRoles.length + 1}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      No menus match "{search}".
                    </td>
                  </tr>
                ) : (
                  filteredTree.map((group) => {
                    if (!group.children) {
                      return (
                        <tr key={group.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            {group.label}
                          </td>
                          {activeRoles.map((role) => {
                            const visible = canActiveRoleView(role, group.id);
                            const locked = role.id === lockedSuperId;
                            return (
                              <td key={role.id} className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() => toggleMenuForRole(role.id, group.id)}
                                  aria-label={`${group.label} for ${role.name}`}
                                  className={`w-6 h-6 rounded-md inline-flex items-center justify-center transition-colors ${
                                    locked ? 'cursor-not-allowed' : 'cursor-pointer'
                                  } ${
                                    visible
                                      ? locked
                                        ? 'bg-slate-200 text-slate-600'
                                        : 'bg-orange-500 text-white hover:bg-orange-600'
                                      : 'border border-slate-300 bg-white hover:border-orange-400'
                                  }`}
                                >
                                  {visible && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    }

                    const isExpanded =
                      Boolean(search.trim()) || Boolean(expandedGroups[group.id]);
                    const childIds = group.children.map((c) => c.id);

                    return (
                      <React.Fragment key={group.id}>
                        <tr className="bg-slate-50/60 hover:bg-slate-50">
                          <td className="px-5 py-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedGroups((prev) => ({
                                  ...prev,
                                  [group.id]: !isExpanded,
                                }))
                              }
                              className="flex items-center gap-2 font-semibold text-slate-900 cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              <span>{group.label}</span>
                              <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                                ({childIds.length})
                              </span>
                            </button>
                          </td>
                          {activeRoles.map((role) => {
                            const locked = role.id === lockedSuperId;
                            const visibleChildrenCount = childIds.filter((id) =>
                              canActiveRoleView(role, id)
                            ).length;
                            const allOn = visibleChildrenCount === childIds.length;
                            const someOn = visibleChildrenCount > 0 && !allOn;
                            return (
                              <td key={role.id} className="px-4 py-2.5 text-center">
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() => toggleGroupForRole(role.id, childIds)}
                                  title={
                                    locked
                                      ? 'Full access role is locked'
                                      : `Toggle all ${group.label} menus`
                                  }
                                  className={`px-2 py-0.5 rounded text-[11px] font-semibold tabular-nums transition-colors ${
                                    locked ? 'cursor-not-allowed' : 'cursor-pointer'
                                  } ${
                                    allOn
                                      ? locked
                                        ? 'bg-slate-200 text-slate-600'
                                        : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                                      : someOn
                                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                      : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                  }`}
                                >
                                  {visibleChildrenCount}/{childIds.length}
                                </button>
                              </td>
                            );
                          })}
                        </tr>

                        {isExpanded &&
                          group.children.map((child) => (
                            <tr key={child.id} className="hover:bg-slate-50/70">
                              <td className="pl-11 pr-5 py-2.5 text-slate-700">
                                {child.label}
                              </td>
                              {activeRoles.map((role) => {
                                const visible = canActiveRoleView(role, child.id);
                                const locked = role.id === lockedSuperId;
                                return (
                                  <td key={role.id} className="px-4 py-2.5 text-center">
                                    <button
                                      type="button"
                                      disabled={locked}
                                      onClick={() =>
                                        toggleMenuForRole(role.id, child.id)
                                      }
                                      aria-label={`${child.label} for ${role.name}`}
                                      className={`w-5 h-5 rounded inline-flex items-center justify-center transition-colors ${
                                        locked ? 'cursor-not-allowed' : 'cursor-pointer'
                                      } ${
                                        visible
                                          ? locked
                                            ? 'bg-slate-200 text-slate-600'
                                            : 'bg-orange-500 text-white hover:bg-orange-600'
                                          : 'border border-slate-300 bg-white hover:border-orange-400'
                                      }`}
                                    >
                                      {visible && (
                                        <Check className="w-3 h-3 stroke-[3]" />
                                      )}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* BY ROLE DETAIL VIEW */
          selectedRole && (
            <div className="divide-y divide-slate-100">
              <div className="px-5 py-3.5 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                    <span>{selectedRole.name}</span>
                    {selectedRole.id === lockedSuperId && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[11px] font-semibold">
                        <Lock className="w-3 h-3" />
                        Full Access Locked
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedRole.description}
                  </p>
                </div>
                {!isMerchant && onPreviewRole && (
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewRole(
                        previewRoleId === selectedRole.id ? null : selectedRole.id
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-600 cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {previewRoleId === selectedRole.id
                      ? 'Stop Preview'
                      : 'Preview Sidebar'}
                  </button>
                )}
              </div>

              {filteredTree.map((group) => {
                const locked = selectedRole.id === lockedSuperId;
                if (!group.children) {
                  const visible = canActiveRoleView(selectedRole, group.id);
                  return (
                    <div
                      key={group.id}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <span className="text-xs font-semibold text-slate-900">
                        {group.label}
                      </span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-[11px] font-medium ${
                            visible ? 'text-orange-600' : 'text-slate-400'
                          }`}
                        >
                          {visible ? 'Can View' : 'Hidden'}
                        </span>
                        <PillSwitch
                          checked={visible}
                          disabled={locked}
                          label={`Toggle ${group.label}`}
                          onChange={() => toggleMenuForRole(selectedRole.id, group.id)}
                        />
                      </div>
                    </div>
                  );
                }

                const childIds = group.children.map((c) => c.id);
                const visibleCount = childIds.filter((id) =>
                  canActiveRoleView(selectedRole, id)
                ).length;
                const allOn = visibleCount === childIds.length;
                const isExpanded =
                  Boolean(search.trim()) || Boolean(expandedGroups[group.id]);

                return (
                  <div key={group.id}>
                    <div className="px-5 py-3 bg-slate-50/40 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroups((prev) => ({
                            ...prev,
                            [group.id]: !isExpanded,
                          }))
                        }
                        className="flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>{group.label}</span>
                        <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                          {visibleCount} / {childIds.length}
                        </span>
                      </button>
                      <PillSwitch
                        checked={allOn}
                        disabled={locked}
                        label={`Toggle all ${group.label}`}
                        onChange={() => toggleGroupForRole(selectedRole.id, childIds)}
                      />
                    </div>
                    {isExpanded && (
                      <div className="divide-y divide-slate-100 border-t border-slate-100">
                        {group.children.map((child) => {
                          const visible = canActiveRoleView(selectedRole, child.id);
                          return (
                            <div
                              key={child.id}
                              className="pl-11 pr-5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/60"
                            >
                              <span className="text-xs text-slate-700">
                                {child.label}
                              </span>
                              <div className="flex items-center gap-3">
                                <span
                                  className={`text-[11px] font-medium ${
                                    visible ? 'text-orange-600' : 'text-slate-400'
                                  }`}
                                >
                                  {visible ? 'Can View' : 'Hidden'}
                                </span>
                                <PillSwitch
                                  checked={visible}
                                  disabled={locked}
                                  label={`Toggle ${child.label}`}
                                  onChange={() =>
                                    toggleMenuForRole(selectedRole.id, child.id)
                                  }
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* New Role Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateRole}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                {isMerchant ? 'New Merchant Role' : 'New Platform Role'}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Role Name *</span>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder={
                    isMerchant
                      ? 'e.g. Shift Supervisor'
                      : 'e.g. Loyalty Operator'
                  }
                  className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-400"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Description</span>
                <input
                  type="text"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Short note about what this role manages"
                  className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-400"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">
                  Start With Menus From
                </span>
                <select
                  value={copyFromRoleId}
                  onChange={(e) => setCopyFromRoleId(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-orange-400"
                >
                  <option value="empty">Dashboard only</option>
                  {activeRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      Copy from {r.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Create Role
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Share Access Links Modal */}
      {shareModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShareModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Share Access Links"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Assigned Share Links
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  No login needed. Recipients only see the assigned system and menus — switcher bars are hidden.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close share links dialog"
                onClick={() => setShareModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-xs">
              {/* Platform CMS Role Links */}
              <div className="space-y-2.5">
                <p className="font-semibold text-slate-900">
                  Platform CMS Links (by Role)
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {state.roles.map((r) => {
                    const url = buildRoleShareUrl(r);
                    const isCopied = copiedKey === `modal_${r.id}`;
                    const menuCount = getVisibleCount(r, false);
                    return (
                      <div key={r.id} className="p-3.5 bg-white space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {r.name}
                              {r.id === 'role_super' && (
                                <span className="ml-2 text-[11px] font-normal text-amber-700">
                                  Full access — keep private
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {r.id === 'role_super'
                                ? 'All Platform CMS menus'
                                : `${menuCount} / ${ALL_PLATFORM_MENU_IDS.length} assigned menus`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void copyShareUrl(url, `modal_${r.id}`, r.name)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                              isCopied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-orange-500 hover:bg-orange-600 text-white'
                            }`}
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{isCopied ? 'Copied' : 'Copy Link'}</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          readOnly
                          value={url}
                          onFocus={(e) => e.currentTarget.select()}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-600"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Merchant CMS Role Links */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    Merchant CMS Links (by Store &amp; Role)
                  </p>
                  <select
                    aria-label="Select store for merchant role links"
                    value={shareMerchantId}
                    onChange={(e) => setShareMerchantId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  >
                    {state.merchants.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {merchantRoles.map((mr) => {
                    const url = buildMerchantShareUrl(shareMerchantId, mr);
                    const isCopied = copiedKey === `modal_m_${mr.id}`;
                    const menuCount = getVisibleCount(mr, true);
                    return (
                      <div key={mr.id} className="p-3.5 bg-white space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {mr.name}
                              {mr.id === 'mrole_owner' && (
                                <span className="ml-2 text-[11px] font-normal text-amber-700">
                                  Full store access — keep private
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {selectedMerchantName} ·{' '}
                              {mr.id === 'mrole_owner'
                                ? 'All Merchant CMS menus'
                                : `${menuCount} / ${ALL_MERCHANT_MENU_IDS.length} assigned menus`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void copyShareUrl(
                                url,
                                `modal_m_${mr.id}`,
                                `${selectedMerchantName} (${mr.name})`
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                              isCopied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-orange-500 hover:bg-orange-600 text-white'
                            }`}
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{isCopied ? 'Copied' : 'Copy Link'}</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          readOnly
                          value={url}
                          onFocus={(e) => e.currentTarget.select()}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-600"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* User Side Link */}
              <div className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div>
                    <p className="font-semibold text-slate-900">User App Only</p>
                    <p className="text-[11px] text-slate-500">
                      Locks visitor to the consumer User Side view.
                    </p>
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={buildUserShareUrl()}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void copyShareUrl(buildUserShareUrl(), 'modal_user', 'User App')
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer shrink-0 self-start sm:self-end"
                >
                  {copiedKey === 'modal_user' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'modal_user' ? 'Copied' : 'Copy User Link'}</span>
                </button>
              </div>

              <p className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                Tip: Custom role menu assignments are encoded right inside the link URL, so both Platform CMS and Merchant CMS links work on GitHub Pages across different devices without a backend database. Changing a role’s menus later requires copying and sending the updated link.
              </p>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
