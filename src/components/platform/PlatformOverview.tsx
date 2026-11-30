import React from 'react';
import {
  Activity,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  Store,
  Tag,
  Users,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { StatusLabel } from '../shared/TopGoBrand';

export const PlatformOverview: React.FC<{
  onNavigate: (section: string) => void;
}> = ({ onNavigate }) => {
  const { state, setMerchantStatus, showToast } = useTopGo();

  const totalUsers = state.users.length;
  const activeUsers = state.users.filter((u) => u.status === 'active').length;
  const totalMerchants = state.merchants.length;
  const activeMerchants = state.merchants.filter((m) => m.status === 'active').length;
  const pendingMerchants = state.merchants.filter((m) => m.status === 'pending');
  const totalBookings = state.bookings.length;
  const totalDeals = state.groupDeals.length;
  const totalTxVolume = state.transactions.reduce((sum, tx) => sum + tx.amount, 0);

  const kpis = [
    {
      label: 'Total Users',
      value: totalUsers.toLocaleString(),
      sub: `${activeUsers} active accounts`,
      icon: <Users className="w-4 h-4 text-orange-600" />,
      nav: 'users',
    },
    {
      label: 'Merchants',
      value: totalMerchants.toLocaleString(),
      sub: `${activeMerchants} active · ${pendingMerchants.length} pending`,
      icon: <Store className="w-4 h-4 text-orange-600" />,
      nav: 'merchants',
    },
    {
      label: 'Pending Approvals',
      value: pendingMerchants.length.toString(),
      sub: 'Awaiting onboarding review',
      icon: <Clock className="w-4 h-4 text-amber-600" />,
      nav: 'merchants',
    },
    {
      label: 'Total Bookings',
      value: totalBookings.toString(),
      sub: `${state.bookings.filter((b) => b.status === 'confirmed').length} confirmed`,
      icon: <CalendarCheck className="w-4 h-4 text-orange-600" />,
      nav: 'bookings',
    },
    {
      label: 'Group Deals',
      value: totalDeals.toString(),
      sub: `${state.groupDeals.filter((d) => d.status === 'active').length} live offers`,
      icon: <Tag className="w-4 h-4 text-orange-600" />,
      nav: 'deals',
    },
    {
      label: 'Transactions GMV',
      value: `$${totalTxVolume.toFixed(2)}`,
      sub: `${state.transactions.length} completed payments`,
      icon: <DollarSign className="w-4 h-4 text-emerald-600" />,
      nav: 'finance_transactions',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">
            Platform Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time operational snapshot across TopGo User App and Merchant stores
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('config_categories')}
          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 self-start transition-colors cursor-pointer"
        >
          <span>Manage Configuration</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.nav)}
            className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-orange-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
              <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                {kpi.icon}
              </div>
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {kpi.value}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">{kpi.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pending Merchant Approvals */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Pending Merchant Approvals
              </h2>
              <p className="text-xs text-slate-500">
                Approve stores to publish them live on User Side
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('merchants')}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingMerchants.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                All merchant applications have been reviewed.
              </div>
            ) : (
              pendingMerchants.map((m) => (
                <div
                  key={m.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{m.name}</p>
                    <p className="text-xs text-slate-500">
                      {m.city} · {m.district} · Submitted {m.createdAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setMerchantStatus(m.id, 'active');
                        showToast(`${m.name} approved and published live!`);
                      }}
                      className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Platform Activity Feed */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-orange-600" />
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Platform Activity
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('settings_audit')}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
            >
              Audit Logs
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {state.auditLogs.slice(0, 7).map((log) => (
              <div
                key={log.id}
                className="px-5 py-3 flex items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {log.action}{' '}
                    <span className="font-normal text-slate-500">· {log.target}</span>
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    {log.actor} ({log.system})
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  {log.timestamp}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Bookings Quick Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Recent Platform Bookings
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
          >
            Manage Bookings
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold">Booking ID</th>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Merchant</th>
                <th className="px-5 py-3 font-semibold">Schedule</th>
                <th className="px-5 py-3 font-semibold text-right">Guests</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.bookings.slice(0, 5).map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-mono text-slate-500">{b.id}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">{b.customerName}</td>
                  <td className="px-5 py-3 text-slate-700">
                    {state.merchants.find((m) => m.id === b.merchantId)?.name ?? b.merchantId}
                  </td>
                  <td className="px-5 py-3 text-slate-600 tabular-nums">
                    {b.date} · {b.time}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">{b.guests}</td>
                  <td className="px-5 py-3">
                    <StatusLabel status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
