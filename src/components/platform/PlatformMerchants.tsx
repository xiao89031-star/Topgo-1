import React, { useMemo, useState } from 'react';
import { BadgeCheck, Eye, Search, Store, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { Merchant, MerchantStatus } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformConfirmDialog,
  PlatformEmptyState,
  PlatformPagination,
  PlatformPermissionDenied,
} from './PlatformUi';

export const PlatformMerchants: React.FC = () => {
  const {
    state,
    hasAdminPermission,
    setActiveMerchantId,
    setActiveSystem,
    refreshFromBackend,
    showToast,
  } = useTopGo();

  const [tab, setTab] = useState<'all' | 'applications'>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MerchantStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    merchant: Merchant;
    nextStatus: MerchantStatus;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const canApprove = hasAdminPermission('merchants.approve');

  const filtered = useMemo(() => {
    return state.merchants.filter((m) => {
      if (tab === 'applications' && m.status !== 'pending') return false;
      if (tab === 'all' && statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.city.toLowerCase().includes(q) ||
          m.district.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.merchants, tab, statusFilter, search]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const executeStatusChange = async (reason: string) => {
    if (!actionTarget) return;
    setBusy(true);
    const res = await apiRequest<{ merchant: Merchant }>(
      `/api/platform/merchants/${actionTarget.merchant.id}/status`,
      {
        method: 'PATCH',
        body: { status: actionTarget.nextStatus, reason },
      }
    );
    setBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Merchant status update failed.');
      return;
    }
    showToast(`${actionTarget.merchant.name} updated to "${actionTarget.nextStatus}".`);
    if (selectedMerchant?.id === actionTarget.merchant.id && res.data?.merchant) {
      setSelectedMerchant(res.data.merchant);
    }
    setActionTarget(null);
    await refreshFromBackend();
  };

  const toggleVerification = async (m: Merchant) => {
    const res = await apiRequest<{ merchant: Merchant }>(`/api/platform/merchants/${m.id}/verify`, {
      method: 'PATCH',
      body: { verified: !m.verified },
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to toggle verification.');
      return;
    }
    showToast(`${m.name} marked as ${!m.verified ? 'Verified' : 'Unverified'}.`);
    if (selectedMerchant?.id === m.id && res.data?.merchant) {
      setSelectedMerchant(res.data.merchant);
    }
    await refreshFromBackend();
  };

  if (!hasAdminPermission('merchants.read')) {
    return <PlatformPermissionDenied moduleName="Merchant Management" requiredPermission="merchants.read" />;
  }

  const pendingCount = state.merchants.filter((m) => m.status === 'pending').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Merchant Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify merchant applications, manage shop status, and enforce visibility rules (suspended shops are hidden from User App)
          </p>
        </div>
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            All Merchants & Shops ({state.merchants.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('applications');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'applications' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Pending Applications ({pendingCount})
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search merchant name, city, district, or email..."
            aria-label="Search merchants"
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
        </div>
        {tab === 'all' && (
          <select
            aria-label="Filter merchants by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | MerchantStatus);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <PlatformEmptyState
          title="No merchants match your filters"
          description="Adjust the status filter or search query to inspect other merchants."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Merchant & Shop</th>
                  <th className="px-4 py-3 font-semibold">Category & Subcategories</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold text-right">Rating</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((m) => {
                  const cat = state.categories.find((c) => c.id === m.mainCategoryId);
                  const subs = state.subcategories
                    .filter((s) => m.subcategoryIds.includes(s.id))
                    .map((s) => s.name.en);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-slate-900">{m.name}</p>
                          {m.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-label="Verified merchant" />
                          )}
                        </div>
                        <p className="text-slate-500">{m.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{cat?.name.en ?? m.mainCategoryId}</p>
                        <p className="text-slate-500 truncate max-w-[200px]">
                          {subs.length > 0 ? subs.join(' · ') : 'No subcategories'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {m.district}, {m.city}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {m.rating.toFixed(1)}★ ({m.reviewCount})
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={m.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedMerchant(m)}
                            aria-label={`Inspect ${m.name}`}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMerchantId(m.id);
                              setActiveSystem('merchant');
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Store className="w-3 h-3" />
                            <span>Store CMS</span>
                          </button>
                          {canApprove && m.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setActionTarget({ merchant: m, nextStatus: 'active' })}
                                className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => setActionTarget({ merchant: m, nextStatus: 'rejected' })}
                                className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {canApprove && m.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => setActionTarget({ merchant: m, nextStatus: 'suspended' })}
                              className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                            >
                              Suspend
                            </button>
                          )}
                          {canApprove && (m.status === 'suspended' || m.status === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => setActionTarget({ merchant: m, nextStatus: 'active' })}
                              className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PlatformPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
        </div>
      )}

      {/* Merchant & Shop Details Drawer */}
      {selectedMerchant && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Merchant & Shop Details"
        >
          <div className="bg-white w-full max-w-xl h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {selectedMerchant.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedMerchant.district}, {selectedMerchant.city} · Submitted {selectedMerchant.createdAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMerchant(null)}
                aria-label="Close merchant detail drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2">
                  <StatusLabel status={selectedMerchant.status} size="md" />
                  <span className="font-medium text-slate-600">
                    {selectedMerchant.verified ? 'Verified Business' : 'Unverified'}
                  </span>
                </div>
                {canApprove && (
                  <button
                    type="button"
                    onClick={() => void toggleVerification(selectedMerchant)}
                    className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    {selectedMerchant.verified ? 'Revoke Verification' : 'Mark Verified'}
                  </button>
                )}
              </div>

              {selectedMerchant.reviewReason && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                  <p className="font-semibold">Latest Review Note ({selectedMerchant.reviewedBy || 'Admin'}):</p>
                  <p className="mt-1">{selectedMerchant.reviewReason}</p>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900">Shop Profile & Contact</h3>
                <p className="text-slate-600 leading-relaxed">{selectedMerchant.description}</p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Address</span>
                    <span className="font-medium text-slate-900">{selectedMerchant.address}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Hours</span>
                    <span className="font-medium text-slate-900">{selectedMerchant.businessHours}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Phone</span>
                    <span className="font-medium text-slate-900">{selectedMerchant.phone}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Coordinates</span>
                    <span className="font-mono text-slate-900">
                      {selectedMerchant.lat.toFixed(4)}, {selectedMerchant.lng.toFixed(4)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900">
                  Shop Media ({selectedMerchant.photos.length})
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {selectedMerchant.photos.map((ph) => (
                    <div key={ph.id} className="rounded-lg border border-slate-200 overflow-hidden">
                      <div className="aspect-[4/3] bg-slate-100">
                        <SafeImage src={ph.url} alt={ph.caption} />
                      </div>
                      <div className="p-1.5 flex items-center justify-between gap-1">
                        <StatusLabel status={ph.approvalStatus} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(actionTarget)}
        title={
          actionTarget?.nextStatus === 'active'
            ? 'Approve / Activate Merchant'
            : actionTarget?.nextStatus === 'rejected'
            ? 'Reject Merchant Application'
            : 'Suspend Merchant & Hide Shop'
        }
        description={
          actionTarget?.nextStatus === 'suspended'
            ? `Suspending ${actionTarget.merchant.name} hides the shop, its deals, and its official posts from the User App.`
            : actionTarget?.nextStatus === 'rejected'
            ? `Reject ${actionTarget.merchant.name}'s onboarding application and record a rejection reason.`
            : `Approve and publish ${actionTarget?.merchant.name} as an active TopGo merchant.`
        }
        confirmLabel={
          actionTarget?.nextStatus === 'active'
            ? 'Approve & Activate'
            : actionTarget?.nextStatus === 'rejected'
            ? 'Reject Application'
            : 'Suspend Merchant'
        }
        tone={actionTarget?.nextStatus === 'active' ? 'orange' : 'danger'}
        requireReason={actionTarget?.nextStatus === 'rejected' || actionTarget?.nextStatus === 'suspended'}
        reasonLabel={actionTarget?.nextStatus === 'rejected' ? 'Rejection Reason' : 'Suspension Reason'}
        busy={busy}
        onCancel={() => setActionTarget(null)}
        onConfirm={(reason) => void executeStatusChange(reason)}
      />
    </div>
  );
};
