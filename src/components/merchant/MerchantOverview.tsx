import React from 'react';
import {
  ArrowUpRight,
  CalendarCheck,
  DollarSign,
  Eye,
  Heart,
  MessageSquare,
  Star,
  Tag,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Merchant } from '../../types/topgo';

export const MerchantOverview: React.FC<{
  merchant: Merchant;
  onNavigate: (tab: string) => void;
}> = ({ merchant, onNavigate }) => {
  const { state, updateBookingStatus, showToast } = useTopGo();

  const shopBookings = state.bookings.filter((b) => b.merchantId === merchant.id);
  const pendingBookings = shopBookings.filter((b) => b.status === 'pending');
  const shopDeals = state.groupDeals.filter((d) => d.merchantId === merchant.id);
  const dealSalesCount = shopDeals.reduce((sum, d) => sum + d.soldCount, 0);
  const shopTransactions = state.transactions.filter((t) => t.merchantId === merchant.id);
  const netRevenue = shopTransactions.reduce((sum, t) => sum + t.netAmount, 0);
  const shopReviews = state.reviews.filter(
    (r) => r.merchantId === merchant.id && r.status === 'approved'
  );

  const kpis = [
    {
      label: 'Shop Views',
      value: merchant.views.toLocaleString(),
      sub: 'Last 30 days',
      icon: <Eye className="w-4 h-4 text-orange-600" />,
      nav: 'profile',
    },
    {
      label: 'Favorites',
      value: merchant.favorites.toLocaleString(),
      sub: 'Saved by users',
      icon: <Heart className="w-4 h-4 text-rose-500" />,
      nav: 'profile',
    },
    {
      label: 'Rating & Reviews',
      value: `${merchant.rating.toFixed(1)}★`,
      sub: `${merchant.reviewCount} verified reviews`,
      icon: <Star className="w-4 h-4 text-amber-500" />,
      nav: 'reviews',
    },
    {
      label: 'Bookings',
      value: shopBookings.length.toString(),
      sub: `${pendingBookings.length} pending action`,
      icon: <CalendarCheck className="w-4 h-4 text-orange-600" />,
      nav: 'bookings',
    },
    {
      label: 'Group Deal Sales',
      value: dealSalesCount.toLocaleString(),
      sub: `${shopDeals.filter((d) => d.status === 'active').length} active promos`,
      icon: <Tag className="w-4 h-4 text-orange-600" />,
      nav: 'deals',
    },
    {
      label: 'Net Revenue',
      value: `$${netRevenue.toFixed(2)}`,
      sub: 'After platform commission',
      icon: <DollarSign className="w-4 h-4 text-emerald-600" />,
      nav: 'finance',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">
            {merchant.name} — Store Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {merchant.district}, {merchant.city} · Live updates publish directly to TopGo User Side
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <span>Edit Shop Profile</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* KPI Cards */}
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
            <p className="text-xs text-slate-500 mt-1">{kpi.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pending Bookings Queue */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Pending Booking Requests ({pendingBookings.length})
              </h2>
              <p className="text-xs text-slate-500">
                Confirming notifies the customer in TopGo User App immediately
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
            >
              All Bookings
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingBookings.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No pending booking requests at the moment.
              </p>
            ) : (
              pendingBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {bk.customerName} · {bk.guests} guests
                    </p>
                    <p className="text-slate-500 tabular-nums mt-0.5">
                      {bk.date} at {bk.time} · {bk.customerPhone}
                    </p>
                    {bk.notes && (
                      <p className="text-slate-600 mt-1 italic">"{bk.notes}"</p>
                    )}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        updateBookingStatus(bk.id, 'confirmed', 'Merchant CMS');
                        showToast(`Booking ${bk.id} confirmed!`);
                      }}
                      className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateBookingStatus(bk.id, 'rejected', 'Merchant CMS');
                        showToast(`Booking ${bk.id} declined.`);
                      }}
                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Store Activity & Reviews */}
        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-orange-600" />
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Recent Customer Reviews
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reviews')}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
            >
              Reply
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {shopReviews.slice(0, 3).map((r) => (
              <div key={r.id} className="px-5 py-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{r.userName}</span>
                  <span className="font-bold text-amber-600 tabular-nums">{r.rating}★</span>
                </div>
                <p className="text-slate-600 line-clamp-2">{r.comment}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-400">{r.createdAt}</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                      r.merchantReply
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {r.merchantReply ? 'Replied' : 'Needs Reply'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
