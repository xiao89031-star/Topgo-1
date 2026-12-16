import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import { StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPermissionDenied,
} from './PlatformUi';

interface AnalyticsPayload {
  users: { total: number; active: number; suspended: number };
  merchants: { total: number; active: number; pending: number; suspended: number; rejected: number };
  shopPerformance: {
    id: string;
    name: string;
    city: string;
    status: string;
    rating: number;
    reviewCount: number;
    views: number;
    favorites: number;
    bookings: number;
    dealsSold: number;
  }[];
  productPerformance: {
    id: string;
    name: string;
    merchantName: string;
    categoryName: string;
    price: number;
    status: string;
  }[];
  deals: { total: number; published: number; pendingApproval: number; totalSold: number };
  vouchers: { totalClaims: number; redeemed: number; active: number; redemptionRatePercent: number };
  communityEngagement: {
    totalPosts: number;
    merchantPosts: number;
    userPosts: number;
    publishedPosts: number;
    pendingPosts: number;
    totalLikes: number;
    totalComments: number;
    openReports: number;
  };
  bookings: { total: number; confirmed: number; completed: number; cancelled: number; pending: number };
  revenue: { gmv: number; platformRevenue: number; transactionCount: number };
}

export const PlatformAnalytics: React.FC = () => {
  const { state, hasAdminPermission, showToast } = useTopGo();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const buildLocalAnalytics = useCallback((): AnalyticsPayload => {
    const merchantMap = new Map(state.merchants.map((m) => [m.id, m.name]));
    const catMap = new Map(state.productCategories.map((c) => [c.id, c.name.en]));
    const gmv = state.transactions.reduce((s, t) => s + t.amount, 0);
    const platformRevenue = state.transactions.reduce((s, t) => s + t.commission, 0);
    const redeemed = state.vouchers.filter((v) => v.status === 'redeemed').length;
    const totalClaims = state.vouchers.length;

    return {
      users: {
        total: state.users.length,
        active: state.users.filter((u) => u.status === 'active').length,
        suspended: state.users.filter((u) => u.status === 'suspended').length,
      },
      merchants: {
        total: state.merchants.length,
        active: state.merchants.filter((m) => m.status === 'active').length,
        pending: state.merchants.filter((m) => m.status === 'pending').length,
        suspended: state.merchants.filter((m) => m.status === 'suspended').length,
        rejected: state.merchants.filter((m) => m.status === 'rejected').length,
      },
      shopPerformance: state.merchants.map((m) => ({
        id: m.id,
        name: m.name,
        city: m.city,
        status: m.status,
        rating: m.rating,
        reviewCount: m.reviewCount,
        views: m.views,
        favorites: m.favorites,
        bookings: state.bookings.filter((b) => b.merchantId === m.id).length,
        dealsSold: state.groupDeals
          .filter((d) => d.merchantId === m.id)
          .reduce((sum, d) => sum + d.soldCount, 0),
      })),
      productPerformance: state.products.map((p) => ({
        id: p.id,
        name: p.name,
        merchantName: merchantMap.get(p.merchantId) ?? p.merchantId,
        categoryName: catMap.get(p.productCategoryId) ?? p.productCategoryId,
        price: p.price,
        status: p.status,
      })),
      deals: {
        total: state.groupDeals.length,
        published: state.groupDeals.filter((d) => d.status === 'active').length,
        pendingApproval: state.groupDeals.filter((d) => d.workflowStatus === 'pending_approval').length,
        totalSold: state.groupDeals.reduce((s, d) => s + d.soldCount, 0),
      },
      vouchers: {
        totalClaims,
        redeemed,
        active: state.vouchers.filter((v) => v.status === 'active').length,
        redemptionRatePercent: totalClaims > 0 ? Math.round((redeemed / totalClaims) * 100) : 0,
      },
      communityEngagement: {
        totalPosts: state.communityPosts.length,
        merchantPosts: state.communityPosts.filter((p) => p.authorType === 'merchant').length,
        userPosts: state.communityPosts.filter((p) => p.authorType === 'user').length,
        publishedPosts: state.communityPosts.filter((p) => p.status === 'published').length,
        pendingPosts: state.communityPosts.filter((p) => p.status === 'pending_review').length,
        totalLikes: state.communityPosts.reduce((s, p) => s + p.likesCount, 0),
        totalComments: state.communityPosts.reduce((s, p) => s + p.commentsCount, 0),
        openReports: state.communityReports.filter((r) => r.status === 'pending').length,
      },
      bookings: {
        total: state.bookings.length,
        confirmed: state.bookings.filter((b) => b.status === 'confirmed').length,
        completed: state.bookings.filter((b) => b.status === 'completed').length,
        cancelled: state.bookings.filter((b) => b.status === 'cancelled').length,
        pending: state.bookings.filter((b) => b.status === 'pending').length,
      },
      revenue: {
        gmv,
        platformRevenue,
        transactionCount: state.transactions.length,
      },
    };
  }, [state]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<AnalyticsPayload>('/api/platform/analytics');
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setData(buildLocalAnalytics());
    }
    setLoading(false);
  }, [buildLocalAnalytics]);

  useEffect(() => {
    if (hasAdminPermission('analytics.read')) {
      void loadAnalytics();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadAnalytics]);

  if (!hasAdminPermission('analytics.read')) {
    return <PlatformPermissionDenied moduleName="Analytics & Reporting" requiredPermission="analytics.read" />;
  }

  if (loading) return <PlatformLoadingState label="Computing live platform analytics..." />;
  if (error || !data) {
    return <PlatformErrorState message={error || 'Unable to load analytics.'} onRetry={loadAnalytics} />;
  }

  const exportCsv = () => {
    const headers = ['Shop Name', 'City', 'Status', 'Rating', 'Reviews', 'Views', 'Favorites', 'Bookings', 'Deals Sold'];
    const rows = data.shopPerformance.map((s) => [
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.city.replace(/"/g, '""')}"`,
      s.status,
      s.rating,
      s.reviewCount,
      s.views,
      s.favorites,
      s.bookings,
      s.dealsSold,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'topgo-shop-analytics.csv';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Analytics CSV exported.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Analytics & Reporting</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time operational metrics aggregated from SQLite across shops, products, deals, vouchers, and community
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="px-3.5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Shop CSV</span>
          </button>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">GMV / Platform Revenue</p>
          <p className="font-display font-bold text-xl text-slate-900 mt-1 tabular-nums">
            ${data.revenue.gmv.toFixed(2)}
          </p>
          <p className="text-[11px] text-orange-600 font-semibold mt-0.5">
            Revenue: ${data.revenue.platformRevenue.toFixed(2)} ({data.revenue.transactionCount} tx)
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Voucher Redemption Rate</p>
          <p className="font-display font-bold text-xl text-emerald-600 mt-1 tabular-nums">
            {data.vouchers.redemptionRatePercent}%
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {data.vouchers.redeemed} redeemed / {data.vouchers.totalClaims} claimed
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Community Engagement</p>
          <p className="font-display font-bold text-xl text-slate-900 mt-1 tabular-nums">
            {data.communityEngagement.totalLikes} likes · {data.communityEngagement.totalComments} comments
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {data.communityEngagement.publishedPosts} published · {data.communityEngagement.openReports} open reports
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Booking Completion</p>
          <p className="font-display font-bold text-xl text-slate-900 mt-1 tabular-nums">
            {data.bookings.completed + data.bookings.confirmed} / {data.bookings.total}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {data.bookings.pending} pending · {data.bookings.cancelled} cancelled
          </p>
        </div>
      </div>

      {/* Shop Performance Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-orange-500" />
          <h2 className="font-display font-bold text-slate-900 text-sm">Shop Performance Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Shop</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Rating</th>
                <th className="px-4 py-3 font-semibold text-right">Views</th>
                <th className="px-4 py-3 font-semibold text-right">Favorites</th>
                <th className="px-4 py-3 font-semibold text-right">Bookings</th>
                <th className="px-4 py-3 font-semibold text-right">Deals Sold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.shopPerformance.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{s.name}</p>
                    <p className="text-[11px] text-slate-500">{s.city}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={s.status} />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold">
                    {s.rating.toFixed(1)}★ ({s.reviewCount})
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{s.views.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{s.favorites.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{s.bookings}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-orange-600">{s.dealsSold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Performance Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Product Catalog Status ({data.productPerformance.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-right">Price</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.productPerformance.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 text-slate-700">{p.merchantName}</td>
                  <td className="px-4 py-3 text-slate-600">{p.categoryName}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold">${p.price.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <StatusLabel status={p.status.replace(/_/g, ' ')} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
