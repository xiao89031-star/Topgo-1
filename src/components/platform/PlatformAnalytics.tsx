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
  const { hasAdminPermission, showToast } = useTopGo();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<AnalyticsPayload>('/api/platform/analytics');
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.error || 'Failed to load analytics report.');
    }
    setLoading(false);
  }, []);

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
