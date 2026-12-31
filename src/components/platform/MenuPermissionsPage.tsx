import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  Lock,
  Plus,
  Search,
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

interface MenuPermissionsPageProps {
  onPreviewRole?: (roleId: string | null) => void;
  previewRoleId?: string | null;
}

const BUILT_IN_ROLE_IDS = new Set(['role_super', 'role_ops', 'role_finance', 'role_viewer']);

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
  return name;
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

  const [viewMode, setViewMode] = useState<'by_menu' | 'by_role'>('by_menu');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    state.roles[1]?.id ?? state.roles[0]?.id ?? 'role_super'
  );
  const [search, setSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    PLATFORM_MENU_TREE.forEach((g) => {
      if (g.children) initial[g.id] = true;
    });
    return initial;
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [copyFromRoleId, setCopyFromRoleId] = useState('empty');

  const selectedRole =
    state.roles.find((r) => r.id === selectedRoleId) ?? state.roles[0];

  const filteredTree = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PLATFORM_MENU_TREE;
    return PLATFORM_MENU_TREE.map((group) => {
      const groupMatch = group.label.toLowerCase().includes(q);
      if (!group.children) return groupMatch ? group : null;
      if (groupMatch) return group;
      const matchedChildren = group.children.filter((c) =>
        c.label.toLowerCase().includes(q)
      );
      if (matchedChildren.length === 0) return null;
      return { ...group, children: matchedChildren };
    }).filter(Boolean) as typeof PLATFORM_MENU_TREE;
  }, [search]);

  const toggleMenuForRole = (roleId: string, menuId: string) => {
    if (roleId === 'role_super') return;
    const role = state.roles.find((r) => r.id === roleId);
    if (!role) return;
    const current = new Set(
      getEffectiveVisibleMenus(role).includes('*')
        ? ALL_PLATFORM_MENU_IDS
        : getEffectiveVisibleMenus(role)
    );
    if (current.has(menuId)) {
      current.delete(menuId);
    } else {
      current.add(menuId);
    }
    updateRoleVisibleMenus(roleId, Array.from(current));
  };

  const toggleGroupForRole = (roleId: string, groupId: string, childIds: string[]) => {
    if (roleId === 'role_super') return;
    const role = state.roles.find((r) => r.id === roleId);
    if (!role) return;
    const current = new Set(
      getEffectiveVisibleMenus(role).includes('*')
        ? ALL_PLATFORM_MENU_IDS
        : getEffectiveVisibleMenus(role)
    );
    const allChecked = childIds.every((id) => current.has(id));
    if (allChecked) {
      childIds.forEach((id) => current.delete(id));
    } else {
      childIds.forEach((id) => current.add(id));
    }
    updateRoleVisibleMenus(roleId, Array.from(current));
    void groupId;
  };

  const setAllForRole = (roleId: string, visible: boolean) => {
    if (roleId === 'role_super') return;
    updateRoleVisibleMenus(roleId, visible ? [...ALL_PLATFORM_MENU_IDS] : []);
    showToast(visible ? 'All menus enabled for role.' : 'All menus hidden for role.');
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    let initialMenus: string[] = ['overview'];
    if (copyFromRoleId !== 'empty') {
      const src = state.roles.find((r) => r.id === copyFromRoleId);
      if (src) {
        const srcMenus = getEffectiveVisibleMenus(src);
        initialMenus = srcMenus.includes('*') ? [...ALL_PLATFORM_MENU_IDS] : [...srcMenus];
      }
    }
    const id = addRole({
      name: newRoleName.trim(),
      description: newRoleDesc.trim(),
      visibleMenus: initialMenus,
    });
    setSelectedRoleId(id);
    setNewRoleName('');
    setNewRoleDesc('');
    setCopyFromRoleId('empty');
    setCreateOpen(false);
    showToast(`Role "${newRoleName.trim()}" created.`);
  };

  const handleDeleteRole = (roleId: string, roleName: string) => {
    if (BUILT_IN_ROLE_IDS.has(roleId)) return;
    deleteRole(roleId);
    if (previewRoleId === roleId) onPreviewRole?.(null);
    setSelectedRoleId('role_ops');
    showToast(`Role "${roleName}" deleted.`);
  };

  const getVisibleCount = (roleId: string) => {
    const role = state.roles.find((r) => r.id === roleId);
    if (!role) return 0;
    if (role.id === 'role_super') return ALL_PLATFORM_MENU_IDS.length;
    const menus = getEffectiveVisibleMenus(role);
    if (menus.includes('*')) return ALL_PLATFORM_MENU_IDS.length;
    return ALL_PLATFORM_MENU_IDS.filter((id) => menus.includes(id)).length;
  };

  const adminsForRole = (roleId: string) =>
    state.adminAccounts.filter((a) => a.roleId === roleId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">
            Menu Permissions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose which roles can see or hide each Platform CMS menu. Changes apply immediately.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {previewRoleId && onPreviewRole && (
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
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Role
          </button>
        </div>
      </div>

      {/* Role Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {state.roles.map((r) => {
          const members = adminsForRole(r.id);
          const count = getVisibleCount(r.id);
          const isPreviewing = previewRoleId === r.id;
          const isSelected = viewMode === 'by_role' && selectedRole?.id === r.id;
          return (
            <div
              key={r.id}
              onClick={() => {
                setSelectedRoleId(r.id);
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
                    {members.length} {members.length === 1 ? 'admin' : 'admins'} ·{' '}
                    {r.id === 'role_super'
                      ? 'All menus'
                      : `${count} / ${ALL_PLATFORM_MENU_IDS.length} menus`}
                  </p>
                </div>
                {onPreviewRole && (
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
              {members.length > 0 && (
                <p className="text-[11px] text-slate-400 mt-2 truncate">
                  {members.map((m) => m.name).join(', ')}
                </p>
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
                placeholder="Search menu..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-orange-400"
              />
            </div>

            {viewMode === 'by_role' && selectedRole && selectedRole.id !== 'role_super' && (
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
                {!BUILT_IN_ROLE_IDS.has(selectedRole.id) && (
                  <button
                    type="button"
                    onClick={() => handleDeleteRole(selectedRole.id, selectedRole.name)}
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
                  <th className="px-5 py-3 font-semibold min-w-[260px]">Menu</th>
                  {state.roles.map((role) => (
                    <th
                      key={role.id}
                      className="px-4 py-3 font-semibold text-center whitespace-nowrap min-w-[110px]"
                    >
                      <div className="inline-flex items-center gap-1">
                        <span>{shortenRoleName(role.name)}</span>
                        {role.id === 'role_super' && (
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
                      colSpan={state.roles.length + 1}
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
                          {state.roles.map((role) => {
                            const visible = canRoleViewMenu(role, group.id);
                            const locked = role.id === 'role_super';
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

                    const isExpanded = Boolean(search.trim()) || Boolean(expandedGroups[group.id]);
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
                          {state.roles.map((role) => {
                            const locked = role.id === 'role_super';
                            const visibleChildrenCount = childIds.filter((id) =>
                              canRoleViewMenu(role, id)
                            ).length;
                            const allOn = visibleChildrenCount === childIds.length;
                            const someOn = visibleChildrenCount > 0 && !allOn;
                            return (
                              <td key={role.id} className="px-4 py-2.5 text-center">
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() =>
                                    toggleGroupForRole(role.id, group.id, childIds)
                                  }
                                  title={
                                    locked
                                      ? 'Super Admin always has full access'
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
                              {state.roles.map((role) => {
                                const visible = canRoleViewMenu(role, child.id);
                                const locked = role.id === 'role_super';
                                return (
                                  <td key={role.id} className="px-4 py-2.5 text-center">
                                    <button
                                      type="button"
                                      disabled={locked}
                                      onClick={() => toggleMenuForRole(role.id, child.id)}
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
                                      {visible && <Check className="w-3 h-3 stroke-[3]" />}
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
                    {selectedRole.id === 'role_super' && (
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
                {onPreviewRole && (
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
                const locked = selectedRole.id === 'role_super';
                if (!group.children) {
                  const visible = canRoleViewMenu(selectedRole, group.id);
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
                  canRoleViewMenu(selectedRole, id)
                ).length;
                const allOn = visibleCount === childIds.length;
                const isExpanded = Boolean(search.trim()) || Boolean(expandedGroups[group.id]);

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
                        onChange={() =>
                          toggleGroupForRole(selectedRole.id, group.id, childIds)
                        }
                      />
                    </div>
                    {isExpanded && (
                      <div className="divide-y divide-slate-100 border-t border-slate-100">
                        {group.children.map((child) => {
                          const visible = canRoleViewMenu(selectedRole, child.id);
                          return (
                            <div
                              key={child.id}
                              className="pl-11 pr-5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/60"
                            >
                              <span className="text-xs text-slate-700">{child.label}</span>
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
                New Role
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
                  placeholder="e.g. Loyalty Operator"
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
                <span className="font-semibold text-slate-700">Start With Menus From</span>
                <select
                  value={copyFromRoleId}
                  onChange={(e) => setCopyFromRoleId(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-orange-400"
                >
                  <option value="empty">Dashboard only</option>
                  {state.roles.map((r) => (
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
    </div>
  );
};
