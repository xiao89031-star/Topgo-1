import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Package, Search, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { Product, ProductStatus } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformConfirmDialog,
  PlatformEmptyState,
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPagination,
  PlatformPermissionDenied,
} from './PlatformUi';

type ProductDecisionAction = 'approve' | 'publish' | 'reject' | 'suspend' | 'activate';

export const PlatformProducts: React.FC = () => {
  const { state, hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selected, setSelected] = useState<Product | null>(null);
  const [decisionTarget, setDecisionTarget] = useState<{
    product: Product;
    action: ProductDecisionAction;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const canApprove = hasAdminPermission('products.approve');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<{ products: Product[] }>('/api/platform/products');
    if (res.ok && res.data) {
      setProducts(res.data.products);
    } else {
      setError(res.error || 'Failed to load products.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (hasAdminPermission('products.read')) {
      void loadProducts();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadProducts]);

  const executeDecision = async (reason: string) => {
    if (!decisionTarget) return;
    setBusy(true);
    const res = await apiRequest<{ product: Product }>(`/api/platform/products/${decisionTarget.product.id}/decision`, {
      method: 'POST',
      body: { action: decisionTarget.action, reason },
    });
    setBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to update product status.');
      return;
    }
    showToast(`Product "${decisionTarget.product.name}" updated (${decisionTarget.action}).`);
    if (selected?.id === decisionTarget.product.id && res.data?.product) {
      setSelected(res.data.product);
    }
    setDecisionTarget(null);
    await loadProducts();
    await refreshFromBackend();
  };

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const shop = state.merchants.find((m) => m.id === p.merchantId)?.name ?? p.shopName ?? '';
        return (
          p.name.toLowerCase().includes(q) ||
          shop.toLowerCase().includes(q) ||
          (p.sku ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, statusFilter, search, state.merchants]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  if (!hasAdminPermission('products.read')) {
    return <PlatformPermissionDenied moduleName="Product Management" requiredPermission="products.read" />;
  }

  const pendingCount = products.filter((p) => p.status === 'pending_review').length;
  const publishedCount = products.filter((p) => p.status === 'published' || p.status === 'approved').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Product Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Moderate merchant product & service listings before publication to the User App
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
            Pending Review: {pendingCount}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
            Published: {publishedCount}
          </span>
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
            placeholder="Search product name, merchant shop, or SKU..."
            aria-label="Search products"
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
        </div>
        <select
          aria-label="Filter products by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | ProductStatus);
            setPage(1);
          }}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending_review">Pending Review</option>
          <option value="published">Published</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="inactive">Inactive / Hidden</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {loading ? (
        <PlatformLoadingState label="Loading product catalog..." />
      ) : error ? (
        <PlatformErrorState message={error} onRetry={loadProducts} />
      ) : filtered.length === 0 ? (
        <PlatformEmptyState title="No products found" description="Try clearing the search or status filter." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Merchant Shop</th>
                  <th className="px-4 py-3 font-semibold">Product Category</th>
                  <th className="px-4 py-3 font-semibold text-right">Price</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((p) => {
                  const shop = state.merchants.find((m) => m.id === p.merchantId);
                  const pCat = state.productCategories.find((c) => c.id === p.productCategoryId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                            {p.images[0] ? (
                              <SafeImage src={p.images[0]} alt={p.name} />
                            ) : (
                              <Package className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate max-w-[200px]">{p.name}</p>
                            <p className="text-[11px] text-slate-500">{p.sku || 'No SKU'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">{shop?.name ?? p.shopName ?? p.merchantId}</td>
                      <td className="px-4 py-3 text-slate-600">{pCat?.name.en ?? p.productCategoryId}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        ${p.price.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={p.status.replace(/_/g, ' ')} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelected(p)}
                            aria-label={`Inspect ${p.name}`}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>
                          {canApprove && p.status === 'pending_review' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setDecisionTarget({ product: p, action: 'publish' })}
                                className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                              >
                                Approve & Publish
                              </button>
                              <button
                                type="button"
                                onClick={() => setDecisionTarget({ product: p, action: 'reject' })}
                                className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {canApprove && (p.status === 'published' || p.status === 'approved') && (
                            <button
                              type="button"
                              onClick={() => setDecisionTarget({ product: p, action: 'suspend' })}
                              className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                            >
                              Hide
                            </button>
                          )}
                          {canApprove && (p.status === 'inactive' || p.status === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => setDecisionTarget({ product: p, action: 'activate' })}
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
          <PlatformPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
        </div>
      )}

      {/* Detail Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Product Detail"
        >
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">{selected.name}</h2>
                <p className="text-xs text-slate-500">
                  {state.merchants.find((m) => m.id === selected.merchantId)?.name ?? selected.merchantId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close product drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {selected.images[0] && (
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                  <SafeImage src={selected.images[0]} alt={selected.name} />
                </div>
              )}
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                <StatusLabel status={selected.status.replace(/_/g, ' ')} size="md" />
                <span className="font-display font-bold text-base text-slate-900 tabular-nums">
                  ${selected.price.toFixed(2)} {selected.currency}
                </span>
              </div>
              <p className="text-slate-700 leading-relaxed">{selected.description}</p>
              {selected.rejectionReason && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                  <p className="font-semibold">Rejection Reason:</p>
                  <p className="mt-0.5">{selected.rejectionReason}</p>
                </div>
              )}
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Moderation Status History</h3>
                <div className="space-y-2">
                  {selected.statusHistory.map((h, i) => (
                    <div key={`${h.timestamp}-${i}`} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900 capitalize">{h.status.replace(/_/g, ' ')}</span>
                        <span className="font-mono text-[11px] text-slate-500">{h.timestamp}</span>
                      </div>
                      <p className="text-slate-600 mt-0.5">
                        Actor: {h.actor} {h.reason ? `· Reason: ${h.reason}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(decisionTarget)}
        title={
          decisionTarget?.action === 'reject'
            ? 'Reject Product Listing'
            : decisionTarget?.action === 'suspend'
            ? 'Hide / Suspend Product'
            : 'Approve & Publish Product'
        }
        description={
          decisionTarget?.action === 'reject'
            ? `Reject "${decisionTarget.product.name}"? A rejection reason is required for merchant notification and audit log.`
            : decisionTarget?.action === 'suspend'
            ? `Hide "${decisionTarget.product.name}" from User App discovery?`
            : `Publish "${decisionTarget?.product.name}" so it becomes visible in the User App?`
        }
        confirmLabel={
          decisionTarget?.action === 'reject'
            ? 'Reject Product'
            : decisionTarget?.action === 'suspend'
            ? 'Hide Product'
            : 'Approve & Publish'
        }
        tone={decisionTarget?.action === 'reject' || decisionTarget?.action === 'suspend' ? 'danger' : 'orange'}
        requireReason={decisionTarget?.action === 'reject'}
        reasonLabel="Rejection Reason"
        busy={busy}
        onCancel={() => setDecisionTarget(null)}
        onConfirm={(reason) => void executeDecision(reason)}
      />
    </div>
  );
};
