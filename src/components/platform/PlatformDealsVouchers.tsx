import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, QrCode, Search, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { DealWorkflowStatus, GroupDeal, Voucher } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformConfirmDialog,
  PlatformEmptyState,
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPagination,
  PlatformPermissionDenied,
} from './PlatformUi';

interface DealsPayload {
  deals: GroupDeal[];
  vouchers: Voucher[];
}

export const PlatformDealsVouchers: React.FC<{
  initialTab?: 'deals' | 'vouchers';
}> = ({ initialTab = 'deals' }) => {
  const { state, hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [tab, setTab] = useState<'deals' | 'vouchers'>(initialTab);
  const [data, setData] = useState<DealsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DealWorkflowStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedDeal, setSelectedDeal] = useState<GroupDeal | null>(null);
  const [decisionTarget, setDecisionTarget] = useState<{
    deal: GroupDeal;
    action: 'approve' | 'publish' | 'reject' | 'suspend' | 'expire';
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const canApprove = hasAdminPermission('deals.approve');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadDeals = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<DealsPayload>('/api/platform/deals');
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.error || 'Failed to load deals and vouchers.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (hasAdminPermission('deals.read')) {
      void loadDeals();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadDeals]);

  const executeDecision = async (reason: string) => {
    if (!decisionTarget) return;
    setBusy(true);
    const res = await apiRequest<{ deal: GroupDeal }>(`/api/platform/deals/${decisionTarget.deal.id}/decision`, {
      method: 'POST',
      body: { action: decisionTarget.action, reason },
    });
    setBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Deal workflow update failed.');
      return;
    }
    showToast(`Deal "${decisionTarget.deal.title}" updated (${decisionTarget.action}).`);
    if (selectedDeal?.id === decisionTarget.deal.id && res.data?.deal) {
      setSelectedDeal(res.data.deal);
    }
    setDecisionTarget(null);
    await loadDeals();
    await refreshFromBackend();
  };

  const deals = data?.deals ?? [];
  const vouchers = data?.vouchers ?? [];

  const filteredDeals = useMemo(() => {
    return deals.filter((d) => {
      const wf = d.workflowStatus ?? (d.status === 'active' ? 'published' : 'suspended');
      if (statusFilter !== 'all' && wf !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const shop = state.merchants.find((m) => m.id === d.merchantId)?.name ?? '';
        return d.title.toLowerCase().includes(q) || shop.toLowerCase().includes(q);
      }
      return true;
    });
  }, [deals, statusFilter, search, state.merchants]);

  const filteredVouchers = useMemo(() => {
    if (!search.trim()) return vouchers;
    const q = search.toLowerCase();
    return vouchers.filter(
      (v) =>
        v.code.toLowerCase().includes(q) ||
        v.title.toLowerCase().includes(q) ||
        v.customerName.toLowerCase().includes(q)
    );
  }, [vouchers, search]);

  if (!hasAdminPermission('deals.read')) {
    return <PlatformPermissionDenied moduleName="Deals & Vouchers" requiredPermission="deals.read" />;
  }

  if (loading) return <PlatformLoadingState label="Loading Best Deals and voucher redemptions..." />;
  if (error || !data) {
    return <PlatformErrorState message={error || 'Unable to load deals.'} onRetry={loadDeals} />;
  }

  const pendingDealsCount = deals.filter((d) => d.workflowStatus === 'pending_approval').length;
  const paginatedDeals = filteredDeals.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Best Deals & Vouchers</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Merchant-sourced Best Deals approval queue, status enforcement, and claimed voucher barcode/QR logs
          </p>
        </div>
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('deals');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'deals' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Merchant Deals ({deals.length}) {pendingDealsCount > 0 ? `· ${pendingDealsCount} Pending` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('vouchers')}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'vouchers' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Claimed Vouchers ({vouchers.length})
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
            placeholder={tab === 'deals' ? 'Search deal title or merchant...' : 'Search voucher code, title, or customer...'}
            aria-label="Search deals or vouchers"
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
        </div>
        {tab === 'deals' && (
          <select
            aria-label="Filter deals by workflow status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | DealWorkflowStatus);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="published">Published</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
            <option value="expired">Expired</option>
          </select>
        )}
      </div>

      {tab === 'deals' ? (
        filteredDeals.length === 0 ? (
          <PlatformEmptyState title="No deals match your filters" description="Try clearing the filter or search query." />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Deal & Merchant</th>
                    <th className="px-4 py-3 font-semibold text-right">Pricing</th>
                    <th className="px-4 py-3 font-semibold text-right">Claims / Stock</th>
                    <th className="px-4 py-3 font-semibold">Validity</th>
                    <th className="px-4 py-3 font-semibold">Workflow Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedDeals.map((d) => {
                    const shop = state.merchants.find((m) => m.id === d.merchantId);
                    const wf = d.workflowStatus ?? (d.status === 'active' ? 'published' : 'suspended');
                    return (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <SafeImage src={d.image} alt={d.title} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate max-w-[220px]">{d.title}</p>
                              <p className="text-[11px] text-slate-500">
                                {shop?.name ?? d.merchantId} · {d.dealType === 'coupon' ? 'Coupon' : 'Group Buy'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          <p className="font-bold text-orange-600">${d.dealPrice.toFixed(2)}</p>
                          <p className="text-[11px] text-slate-400 line-through">${d.originalPrice.toFixed(2)}</p>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                          {d.soldCount} / {d.stock}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                          {d.validFrom} → {d.validTo}
                        </td>
                        <td className="px-4 py-3">
                          <StatusLabel status={wf.replace(/_/g, ' ')} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedDeal(d)}
                              aria-label={`Inspect ${d.title}`}
                              className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </button>
                            {canApprove && wf === 'pending_approval' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setDecisionTarget({ deal: d, action: 'publish' })}
                                  className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                                >
                                  Approve & Publish
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDecisionTarget({ deal: d, action: 'reject' })}
                                  className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {canApprove && (wf === 'published' || wf === 'approved') && (
                              <button
                                type="button"
                                onClick={() => setDecisionTarget({ deal: d, action: 'suspend' })}
                                className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                            {canApprove && (wf === 'suspended' || wf === 'rejected' || wf === 'draft') && (
                              <button
                                type="button"
                                onClick={() => setDecisionTarget({ deal: d, action: 'publish' })}
                                className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                              >
                                Publish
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
            <PlatformPagination page={page} pageSize={pageSize} total={filteredDeals.length} onPageChange={setPage} />
          </div>
        )
      ) : filteredVouchers.length === 0 ? (
        <PlatformEmptyState title="No claimed vouchers found" description="User-claimed vouchers and redemption logs appear here." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Voucher Code (QR / Barcode)</th>
                  <th className="px-4 py-3 font-semibold">Deal / Voucher</th>
                  <th className="px-4 py-3 font-semibold">Customer & Merchant</th>
                  <th className="px-4 py-3 font-semibold text-right">Paid</th>
                  <th className="px-4 py-3 font-semibold">Status & Redemption</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVouchers.map((v) => {
                  const shop = state.merchants.find((m) => m.id === v.merchantId);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded">
                          <QrCode className="w-3.5 h-3.5 text-orange-600" />
                          {v.code}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{v.title}</p>
                        <p className="text-[11px] text-slate-500">Valid until {v.validUntil}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{v.customerName}</p>
                        <p className="text-[11px] text-slate-500">{shop?.name ?? v.merchantId}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">${v.pricePaid.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <StatusLabel status={v.status} />
                        {v.redeemedAt && (
                          <p className="text-[11px] text-slate-500 mt-0.5">Redeemed {v.redeemedAt}</p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deal Detail Drawer */}
      {selectedDeal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Deal Details"
        >
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">{selectedDeal.title}</h2>
                <p className="text-xs text-slate-500">
                  {state.merchants.find((m) => m.id === selectedDeal.merchantId)?.name ?? selectedDeal.merchantId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDeal(null)}
                aria-label="Close deal drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100">
                <SafeImage src={selectedDeal.image} alt={selectedDeal.title} />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Deal Price</span>
                  <span className="font-display font-bold text-base text-orange-600">${selectedDeal.dealPrice.toFixed(2)}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Original</span>
                  <span className="font-display font-bold text-base text-slate-700">${selectedDeal.originalPrice.toFixed(2)}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Claim Limit</span>
                  <span className="font-display font-bold text-base text-slate-900">
                    {selectedDeal.claimLimitPerUser ?? 1} / user
                  </span>
                </div>
              </div>
              <p className="text-slate-700 leading-relaxed">{selectedDeal.description}</p>
              {selectedDeal.redemptionRules && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="font-semibold text-slate-900">Redemption Rules</p>
                  <p className="text-slate-600 mt-0.5">{selectedDeal.redemptionRules}</p>
                </div>
              )}
              {selectedDeal.reviewReason && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                  <p className="font-semibold">Latest Moderation Note ({selectedDeal.reviewedBy ?? 'Admin'}):</p>
                  <p className="mt-0.5">{selectedDeal.reviewReason}</p>
                </div>
              )}
              {selectedDeal.statusHistory && selectedDeal.statusHistory.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Approval History</h3>
                  <div className="space-y-2">
                    {selectedDeal.statusHistory.map((h, i) => (
                      <div key={`${h.timestamp}-${i}`} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold capitalize">{h.status.replace(/_/g, ' ')}</span>
                          <span className="font-mono text-[11px] text-slate-500">{h.timestamp}</span>
                        </div>
                        <p className="text-slate-600 mt-0.5">
                          {h.actor} {h.reason ? `· ${h.reason}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(decisionTarget)}
        title={
          decisionTarget?.action === 'reject'
            ? 'Reject Merchant Deal'
            : decisionTarget?.action === 'suspend'
            ? 'Suspend Active Deal'
            : 'Approve & Publish Best Deal'
        }
        description={
          decisionTarget?.action === 'reject'
            ? `Reject "${decisionTarget.deal.title}"? Rejection reason will be stored in the audit trail.`
            : decisionTarget?.action === 'suspend'
            ? `Suspend "${decisionTarget.deal.title}" so users can no longer claim new vouchers?`
            : `Approve and publish "${decisionTarget?.deal.title}" to the User App Best Deal feed?`
        }
        confirmLabel={
          decisionTarget?.action === 'reject'
            ? 'Reject Deal'
            : decisionTarget?.action === 'suspend'
            ? 'Suspend Deal'
            : 'Approve & Publish'
        }
        tone={decisionTarget?.action === 'reject' || decisionTarget?.action === 'suspend' ? 'danger' : 'orange'}
        requireReason={decisionTarget?.action === 'reject' || decisionTarget?.action === 'suspend'}
        reasonLabel={decisionTarget?.action === 'reject' ? 'Rejection Reason' : 'Suspension Reason'}
        busy={busy}
        onCancel={() => setDecisionTarget(null)}
        onConfirm={(reason) => void executeDecision(reason)}
      />
    </div>
  );
};
