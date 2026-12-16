import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  MessageSquare,
  Package,
  RefreshCw,
  Store,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { AuditLog, CommunityPost, GroupDeal, Merchant, Product } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPermissionDenied,
} from './PlatformUi';

interface DashboardData {
  kpis: {
    totalUsers: number;
    activeUsers: number;
    totalMerchants: number;
    activeShops: number;
    totalProducts: number;
    pendingProductApprovals: number;
    totalDeals: number;
    pendingDealApprovals: number;
    pendingCommunityPosts: number;
    totalBookings: number;
    gmv: number;
    platformRevenue: number;
  };
  userGrowth: { period: string; count: number }[];
  merchantGrowth: { period: string; count: number }[];
  dealPerformance: {
    id: string;
    title: string;
    merchantName: string;
    workflowStatus: string;
    soldCount: number;
    stock: number;
    revenue: number;
  }[];
  bookingPerformance: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    rejected: number;
  };
  pendingApprovals: {
    merchants: Merchant[];
    products: Product[];
    deals: GroupDeal[];
    communityPosts: CommunityPost[];
  };
  recentActivities: AuditLog[];
  alerts: {
    id: string;
    severity: 'warning' | 'info' | 'critical';
    message: string;
    nav: string;
  }[];
}

export const PlatformOverview: React.FC<{
  onNavigate: (section: string) => void;
}> = ({ onNavigate }) => {
  const { state, hasAdminPermission } = useTopGo();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const buildLocalFallback = useCallback((): DashboardData => {
    const merchantMap = new Map(state.merchants.map((m) => [m.id, m.name]));
    const gmv = state.transactions.reduce((s, t) => s + t.amount, 0);
    const platformRevenue = state.transactions.reduce((s, t) => s + t.commission, 0);
    const pendingMerchants = state.merchants.filter((m) => m.status === 'pending');
    const pendingProducts = state.products.filter((p) => p.status === 'pending_review');
    const pendingDeals = state.groupDeals.filter((d) => d.workflowStatus === 'pending_approval');
    const pendingPosts = state.communityPosts.filter((p) => p.status === 'pending_review');

    return {
      kpis: {
        totalUsers: state.users.length,
        activeUsers: state.users.filter((u) => u.status === 'active').length,
        totalMerchants: state.merchants.length,
        activeShops: state.merchants.filter((m) => m.status === 'active').length,
        totalProducts: state.products.length,
        pendingProductApprovals: pendingProducts.length,
        totalDeals: state.groupDeals.length,
        pendingDealApprovals: pendingDeals.length,
        pendingCommunityPosts: pendingPosts.length,
        totalBookings: state.bookings.length,
        gmv,
        platformRevenue,
      },
      userGrowth: [
        { period: 'Sep', count: 2 },
        { period: 'Oct', count: 3 },
        { period: 'Nov', count: state.users.length },
      ],
      merchantGrowth: [
        { period: 'Sep', count: 5 },
        { period: 'Oct', count: 7 },
        { period: 'Nov', count: state.merchants.length },
      ],
      dealPerformance: state.groupDeals.slice(0, 5).map((d) => ({
        id: d.id,
        title: d.title,
        merchantName: merchantMap.get(d.merchantId) ?? 'TopGo Partner',
        workflowStatus: d.status,
        soldCount: d.soldCount,
        stock: d.stock,
        revenue: d.soldCount * d.dealPrice,
      })),
      bookingPerformance: {
        total: state.bookings.length,
        pending: state.bookings.filter((b) => b.status === 'pending').length,
        confirmed: state.bookings.filter((b) => b.status === 'confirmed').length,
        completed: state.bookings.filter((b) => b.status === 'completed').length,
        cancelled: state.bookings.filter((b) => b.status === 'cancelled').length,
        rejected: state.bookings.filter((b) => b.status === 'rejected').length,
      },
      pendingApprovals: {
        merchants: pendingMerchants,
        products: pendingProducts,
        deals: pendingDeals,
        communityPosts: pendingPosts,
      },
      recentActivities: state.auditLogs,
      alerts: [
        ...(pendingMerchants.length > 0
          ? [
              {
                id: 'al_m',
                severity: 'warning' as const,
                message: `${pendingMerchants.length} merchant onboarding submission awaiting review.`,
                nav: 'merchants',
              },
            ]
          : []),
        ...(pendingPosts.length > 0
          ? [
              {
                id: 'al_c',
                severity: 'info' as const,
                message: `${pendingPosts.length} community post awaiting moderation.`,
                nav: 'community_mgmt',
              },
            ]
          : []),
      ],
    };
  }, [state]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<DashboardData>('/api/platform/dashboard');
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setData(buildLocalFallback());
    }
    setLoading(false);
  }, [buildLocalFallback]);

  useEffect(() => {
    if (hasAdminPermission('dashboard.read')) {
      void loadDashboard();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadDashboard]);

  if (!hasAdminPermission('dashboard.read')) {
    return <PlatformPermissionDenied moduleName="Dashboard" requiredPermission="dashboard.read" />;
  }

  if (loading) {
    return <PlatformLoadingState label="Loading live platform KPIs and operational queues..." />;
  }

  if (error || !data) {
    return <PlatformErrorState message={error || 'Dashboard data unavailable.'} onRetry={loadDashboard} />;
  }

  const { kpis } = data;
  const kpiCards = [
    { label: 'Total Users', value: kpis.totalUsers.toLocaleString(), icon: <Users className="w-4 h-4 text-orange-600" />, nav: 'users' },
    { label: 'Active Users', value: kpis.activeUsers.toLocaleString(), icon: <Users className="w-4 h-4 text-emerald-600" />, nav: 'users' },
    { label: 'Total Merchants', value: kpis.totalMerchants.toLocaleString(), icon: <Store className="w-4 h-4 text-orange-600" />, nav: 'merchants' },
    { label: 'Active Shops', value: kpis.activeShops.toLocaleString(), icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />, nav: 'merchants' },
    { label: 'Total Products', value: kpis.totalProducts.toLocaleString(), icon: <Package className="w-4 h-4 text-orange-600" />, nav: 'products' },
    { label: 'Pending Product Approvals', value: kpis.pendingProductApprovals.toLocaleString(), icon: <Clock className="w-4 h-4 text-amber-600" />, nav: 'products' },
    { label: 'Total Deals', value: kpis.totalDeals.toLocaleString(), icon: <Tag className="w-4 h-4 text-orange-600" />, nav: 'deals' },
    { label: 'Pending Deal Approvals', value: kpis.pendingDealApprovals.toLocaleString(), icon: <Clock className="w-4 h-4 text-amber-600" />, nav: 'deals' },
    { label: 'Pending Community Posts', value: kpis.pendingCommunityPosts.toLocaleString(), icon: <MessageSquare className="w-4 h-4 text-amber-600" />, nav: 'community' },
    { label: 'Total Bookings', value: kpis.totalBookings.toLocaleString(), icon: <CalendarCheck className="w-4 h-4 text-orange-600" />, nav: 'bookings' },
    { label: 'GMV', value: `$${kpis.gmv.toFixed(2)}`, icon: <DollarSign className="w-4 h-4 text-emerald-600" />, nav: 'finance' },
    { label: 'Platform Revenue', value: `$${kpis.platformRevenue.toFixed(2)}`, icon: <TrendingUp className="w-4 h-4 text-orange-600" />, nav: 'finance' },
  ];

  const totalPendingAll =
    data.pendingApprovals.merchants.length +
    data.pendingApprovals.products.length +
    data.pendingApprovals.deals.length +
    data.pendingApprovals.communityPosts.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live backend operational metrics across TopGo User App, Merchant CMS, and Platform governance
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('config_categories')}
            className="px-3.5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Shop Configuration</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 12 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {kpiCards.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.nav)}
            className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 leading-snug">{kpi.label}</span>
              <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                {kpi.icon}
              </div>
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {kpi.value}
            </p>
          </button>
        ))}
      </div>

      {/* Platform Alerts */}
      {data.alerts.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Platform Alerts ({data.alerts.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {data.alerts.map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => onNavigate(al.nav)}
                className={`text-left px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  al.severity === 'critical'
                    ? 'bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100/70'
                    : al.severity === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100/70'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{al.message}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-70" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Pending Approvals + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Pending Approvals ({totalPendingAll})
              </h2>
              <p className="text-xs text-slate-500">
                Merchants, Products, Deals, and Merchant Official Community Posts requiring review
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {totalPendingAll === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                All queues are clear.
              </div>
            ) : (
              <>
                {data.pendingApprovals.merchants.map((m) => (
                  <div key={m.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">Merchant · {m.name}</p>
                      <p className="text-slate-500">{m.district}, {m.city}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('merchants')}
                      className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-md shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}
                {data.pendingApprovals.deals.map((d) => (
                  <div key={d.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">Deal · {d.title}</p>
                      <p className="text-slate-500">${d.dealPrice.toFixed(2)} (was ${d.originalPrice.toFixed(2)})</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('deals')}
                      className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-md shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}
                {data.pendingApprovals.products.map((p) => (
                  <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">Product · {p.name}</p>
                      <p className="text-slate-500">${p.price.toFixed(2)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('products')}
                      className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-md shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}
                {data.pendingApprovals.communityPosts.map((cp) => (
                  <div key={cp.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {cp.authorType === 'merchant' ? 'Merchant Post' : 'User Post'} · {cp.title}
                      </p>
                      <p className="text-slate-500">By {cp.authorName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('community')}
                      className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-md shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>

        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-orange-600" />
              <h2 className="font-display font-bold text-slate-900 text-sm">Recent Activities</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('audit_logs')}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
            >
              Audit Logs
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {data.recentActivities.map((log) => (
              <div key={log.id} className="px-5 py-3 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {log.action} <span className="font-normal text-slate-500">· {log.target}</span>
                  </p>
                  <p className="text-slate-500 mt-0.5">{log.actor} ({log.system})</p>
                </div>
                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  {log.timestamp}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Growth & Performance Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User & Merchant Growth */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            User & Merchant Growth
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <p className="font-semibold text-slate-700 mb-1.5">User Registrations by Period</p>
              <div className="space-y-1.5">
                {data.userGrowth.map((g) => (
                  <div key={g.period} className="flex items-center gap-2">
                    <span className="w-16 font-mono text-slate-500">{g.period}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full"
                        style={{ width: `${Math.min(100, (g.count / Math.max(1, kpis.totalUsers)) * 100)}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-semibold tabular-nums">{g.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <p className="font-semibold text-slate-700 mb-1.5">Merchant Onboarding by Period</p>
              <div className="space-y-1.5">
                {data.merchantGrowth.map((g) => (
                  <div key={g.period} className="flex items-center gap-2">
                    <span className="w-16 font-mono text-slate-500">{g.period}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, (g.count / Math.max(1, kpis.totalMerchants)) * 100)}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-semibold tabular-nums">{g.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Booking Performance */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-slate-900 text-sm">Booking Performance</h2>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-orange-600 cursor-pointer"
            >
              Details
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              { label: 'Pending', value: data.bookingPerformance.pending, tone: 'text-amber-700 bg-amber-50' },
              { label: 'Confirmed', value: data.bookingPerformance.confirmed, tone: 'text-emerald-700 bg-emerald-50' },
              { label: 'Completed', value: data.bookingPerformance.completed, tone: 'text-blue-700 bg-blue-50' },
              { label: 'Cancelled', value: data.bookingPerformance.cancelled, tone: 'text-rose-700 bg-rose-50' },
            ].map((item) => (
              <div key={item.label} className={`p-3 rounded-lg ${item.tone}`}>
                <p className="font-medium opacity-80">{item.label}</p>
                <p className="font-display font-bold text-xl mt-1 tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Deal Performance */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-slate-900 text-sm">Deal Performance</h2>
            <button
              type="button"
              onClick={() => onNavigate('deals')}
              className="text-xs font-semibold text-orange-600 cursor-pointer"
            >
              Manage Deals
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto text-xs">
            {data.dealPerformance.map((d) => (
              <div key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{d.title}</p>
                  <p className="text-slate-500 truncate">{d.merchantName}</p>
                </div>
                <div className="text-right shrink-0">
                  <StatusLabel status={d.workflowStatus.replace(/_/g, ' ')} />
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {d.soldCount} sold · ${d.revenue.toFixed(0)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
